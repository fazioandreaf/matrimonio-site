import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteObjects, headObject, readObjectStart } from "@/lib/r2";
import {
	detectImageType,
	galleryConfig,
	getGalleryAccess,
	photoKeys,
	readJsonBody,
	sameImageFamily,
	toGalleryItem,
} from "@/lib/gallery";
import { GALLERY_LIMITS as L } from "@/lib/galleryShared";

// Dopo l'upload: controlla su R2 che i tre file ci siano, che abbiano la
// dimensione dichiarata e che siano davvero immagini. Solo allora la foto
// diventa visibile; altrimenti file e riga vengono cancellati.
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

	const body = await readJsonBody(request, 1024);
	const id = typeof body?.id === "string" ? body.id : "";
	const photo = id ? await prisma.photo.findUnique({ where: { id } }) : null;
	if (!photo || photo.deviceId !== access.deviceId) {
		return NextResponse.json({ error: "Foto non trovata" }, { status: 404 });
	}
	if (photo.status !== "PENDING") {
		return NextResponse.json({ photo: toGalleryItem(config, photo, access) });
	}

	const [original, preview, thumb] = await Promise.all(
		photoKeys(photo).map((key) => headObject(config, key))
	);
	let valid =
		original?.size === photo.size &&
		preview !== null &&
		preview.size <= L.previewMaxBytes &&
		thumb !== null &&
		thumb.size <= L.thumbMaxBytes;

	if (valid) {
		const [originalStart, previewStart, thumbStart] = await Promise.all(
			photoKeys(photo).map((key) => readObjectStart(config, key, 16))
		);
		valid =
			originalStart !== null &&
			sameImageFamily(detectImageType(originalStart), photo.contentType) &&
			previewStart !== null &&
			detectImageType(previewStart) === "image/jpeg" &&
			thumbStart !== null &&
			detectImageType(thumbStart) === "image/jpeg";
	}

	if (!valid) {
		await deleteObjects(config, photoKeys(photo));
		await prisma.photo.delete({ where: { id: photo.id } });
		return NextResponse.json(
			{
				error:
					"Il file non sembra una foto valida o il caricamento non è finito",
			},
			{ status: 422 }
		);
	}

	const visible = await prisma.photo.update({
		where: { id: photo.id },
		data: { status: "VISIBLE" },
	});
	return NextResponse.json({ photo: toGalleryItem(config, visible, access) });
}
