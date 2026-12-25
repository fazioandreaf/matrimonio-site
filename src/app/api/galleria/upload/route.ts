import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteObjects, presignUrl, type R2Config } from "@/lib/r2";
import {
	galleryConfig,
	getGalleryAccess,
	photoKeys,
	readJsonBody,
} from "@/lib/gallery";
import {
	ALLOWED_TYPES,
	GALLERY_LIMITS as L,
	isAllowedType,
	type UploadRequest,
	type UploadResponse,
	type UploadTarget,
} from "@/lib/galleryShared";

// Prepara il caricamento di una foto: controlla i limiti, crea la riga
// in attesa e restituisce tre URL firmati per caricare direttamente su R2
// (originale intatto, anteprima e miniatura). I file non passano da Vercel.

const UPLOAD_URL_TTL = 30 * 60; // secondi
const CACHE_CONTROL = "private, max-age=31536000, immutable";
const STALE_AFTER_MS = 2 * 60 * 60 * 1000;

const isIntIn = (value: unknown, min: number, max: number): value is number =>
	typeof value === "number" &&
	Number.isInteger(value) &&
	value >= min &&
	value <= max;

const cleanText = (value: unknown, max: number) =>
	typeof value === "string"
		? value
				.replace(/[\u0000-\u001f\u007f]/g, "")
				.replace(/\s+/g, " ")
				.trim()
				.slice(0, max)
		: "";

function validate(
	body: Record<string, unknown> | null
): UploadRequest | string {
	if (!body) return "Richiesta non valida";

	const uploaderName = cleanText(body.uploaderName, L.uploaderNameMax + 1);
	if (!uploaderName || uploaderName.length > L.uploaderNameMax) {
		return `Scrivi il tuo nome (max ${L.uploaderNameMax} caratteri)`;
	}
	const contentType =
		typeof body.contentType === "string" ? body.contentType : "";
	if (!isAllowedType(contentType)) {
		return "Formato non supportato: carica foto JPEG, HEIC, PNG o WebP";
	}
	if (!isIntIn(body.size, 1, L.originalMaxBytes)) {
		return "La foto supera i 30 MB";
	}
	if (
		!isIntIn(body.width, 1, L.maxDimension) ||
		!isIntIn(body.height, 1, L.maxDimension)
	) {
		return "Dimensioni della foto non valide";
	}
	if (
		!isIntIn(body.previewSize, 1, L.previewMaxBytes) ||
		!isIntIn(body.thumbSize, 1, L.thumbMaxBytes)
	) {
		return "Anteprima della foto non valida";
	}

	return {
		uploaderName,
		originalName: cleanText(body.originalName, L.originalNameMax) || "foto",
		contentType,
		size: body.size,
		width: body.width,
		height: body.height,
		previewSize: body.previewSize,
		thumbSize: body.thumbSize,
	};
}

function uploadTarget(
	config: R2Config,
	part: UploadTarget["part"],
	key: string,
	contentType: string,
	size: number,
	extraHeaders: Record<string, string> = {}
): UploadTarget {
	const headers = {
		"content-type": contentType,
		"cache-control": CACHE_CONTROL,
		...extraHeaders,
	};
	// content-length è firmato ma non va passato al browser: lo imposta da solo
	// dalla dimensione del file, e R2 rifiuta un file diverso da quello dichiarato
	const url = presignUrl(config, {
		method: "PUT",
		key,
		expiresIn: UPLOAD_URL_TTL,
		headers: { ...headers, "content-length": String(size) },
	});
	return { part, url, headers };
}

// Righe rimaste in attesa (upload interrotti o mai confermati): via file e riga
async function cleanupStalePending(config: R2Config) {
	const stale = await prisma.photo.findMany({
		where: {
			status: "PENDING",
			createdAt: { lt: new Date(Date.now() - STALE_AFTER_MS) },
		},
		take: 10,
	});
	for (const photo of stale) {
		await deleteObjects(config, photoKeys(photo));
		await prisma.photo.delete({ where: { id: photo.id } });
	}
}

export async function POST(request: NextRequest) {
	const config = galleryConfig();
	if (!config) {
		return NextResponse.json(
			{ error: "La galleria non è ancora attiva" },
			{ status: 503 }
		);
	}
	const access = await getGalleryAccess();
	if (!access.guest || !access.deviceId) {
		return NextResponse.json(
			{ error: "Rientra nella galleria con il codice" },
			{ status: 401 }
		);
	}

	const data = validate(await readJsonBody(request, 4096));
	if (typeof data === "string") {
		return NextResponse.json({ error: data }, { status: 400 });
	}

	const [deviceCount, [totals]] = await Promise.all([
		prisma.photo.count({ where: { deviceId: access.deviceId } }),
		prisma.$queryRaw<{ count: number; bytes: number }[]>`
			SELECT COUNT(*)::int AS count, COALESCE(SUM(size), 0)::float8 AS bytes FROM photo`,
	]);
	if (!access.admin && deviceCount >= L.photosPerDevice) {
		return NextResponse.json(
			{
				error: `Hai già caricato ${L.photosPerDevice} foto: grazie! È il massimo per persona.`,
			},
			{ status: 429 }
		);
	}
	if (
		totals.count >= L.totalPhotos ||
		totals.bytes + data.size > L.totalBytes
	) {
		return NextResponse.json({ error: "La galleria è piena" }, { status: 507 });
	}

	const folder = `foto/${crypto.randomUUID()}`;
	const extension = ALLOWED_TYPES[data.contentType];
	const photo = await prisma.photo.create({
		data: {
			originalKey: `${folder}/originale.${extension}`,
			previewKey: `${folder}/anteprima.jpg`,
			thumbKey: `${folder}/miniatura.jpg`,
			originalName: data.originalName,
			contentType: data.contentType,
			size: data.size,
			width: data.width,
			height: data.height,
			uploaderName: data.uploaderName,
			deviceId: access.deviceId,
		},
	});

	const downloadName = `Andrea-Giuliana-${photo.id.slice(-8)}.${extension}`;
	const response: UploadResponse = {
		id: photo.id,
		uploads: [
			uploadTarget(
				config,
				"thumb",
				photo.thumbKey,
				"image/jpeg",
				data.thumbSize
			),
			uploadTarget(
				config,
				"preview",
				photo.previewKey,
				"image/jpeg",
				data.previewSize
			),
			uploadTarget(
				config,
				"original",
				photo.originalKey,
				data.contentType,
				data.size,
				{
					"content-disposition": `attachment; filename="${downloadName}"`,
				}
			),
		],
	};

	// Ogni tanto, dopo aver risposto, ripulisce gli upload abbandonati
	if (Math.random() < 0.2) {
		after(() =>
			cleanupStalePending(config).catch((e) =>
				console.error("Pulizia galleria:", e)
			)
		);
	}

	return NextResponse.json(response);
}
