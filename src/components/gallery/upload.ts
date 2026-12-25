import {
	GALLERY_LIMITS as L,
	isAllowedType,
	type AllowedType,
	type GalleryItem,
	type UploadRequest,
	type UploadResponse,
	type UploadTarget,
} from "@/lib/galleryShared";

// Caricamento di una foto dal browser:
// 1. legge la foto e crea anteprima e miniatura JPEG (l'originale resta intatto)
// 2. chiede al server tre URL firmati
// 3. carica i tre file direttamente su R2, con avanzamento e nuovi tentativi
// 4. chiede al server di controllarli e pubblicare la foto

export class UploadError extends Error {}

class HttpError extends UploadError {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

const NETWORK_ERROR = "Connessione assente o instabile: riprova";

const EXTENSION_TYPES: Record<string, AllowedType> = {
	jpg: "image/jpeg",
	jpeg: "image/jpeg",
	png: "image/png",
	webp: "image/webp",
	heic: "image/heic",
	heif: "image/heif",
};

// Alcuni browser non danno il tipo delle foto HEIC: si usa l'estensione
export function detectFileType(file: File): AllowedType | null {
	const type = file.type.toLowerCase();
	if (type === "image/jpg") return "image/jpeg";
	if (isAllowedType(type)) return type;
	if (type && type !== "application/octet-stream") return null;
	const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
	return EXTENSION_TYPES[extension] ?? null;
}

interface DecodedImage {
	source: CanvasImageSource;
	width: number;
	height: number;
	release: () => void;
}

// Dimensioni già ruotate secondo l'EXIF, come la foto appare sul telefono
async function decodeImage(file: Blob): Promise<DecodedImage> {
	if (typeof createImageBitmap === "function") {
		try {
			const bitmap = await createImageBitmap(file, {
				imageOrientation: "from-image",
			});
			return {
				source: bitmap,
				width: bitmap.width,
				height: bitmap.height,
				release: () => bitmap.close(),
			};
		} catch {
			// Safari con alcune HEIC: si prova con un <img>
		}
	}
	const url = URL.createObjectURL(file);
	const image = new Image();
	image.src = url;
	try {
		await image.decode();
	} catch (error) {
		URL.revokeObjectURL(url);
		throw error;
	}
	return {
		source: image,
		width: image.naturalWidth,
		height: image.naturalHeight,
		release: () => URL.revokeObjectURL(url),
	};
}

function scaledCanvas(
	source: CanvasImageSource,
	width: number,
	height: number,
	maxSide: number
): HTMLCanvasElement {
	const scale = Math.min(1, maxSide / Math.max(width, height));
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(width * scale));
	canvas.height = Math.max(1, Math.round(height * scale));
	const context = canvas.getContext("2d");
	if (!context)
		throw new UploadError("Il browser non riesce a preparare la foto");
	// PNG trasparenti: sfondo bianco invece che nero nel JPEG
	context.fillStyle = "#ffffff";
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.imageSmoothingQuality = "high";
	context.drawImage(source, 0, 0, canvas.width, canvas.height);
	return canvas;
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
	new Promise<Blob>((resolve, reject) =>
		canvas.toBlob(
			(blob) =>
				blob
					? resolve(blob)
					: reject(new UploadError("Anteprima non riuscita")),
			"image/jpeg",
			quality
		)
	);

interface PreparedPhoto {
	contentType: AllowedType;
	width: number;
	height: number;
	preview: Blob;
	thumb: Blob;
}

async function preparePhoto(file: File): Promise<PreparedPhoto> {
	const contentType = detectFileType(file);
	if (!contentType) {
		throw new UploadError(
			"Formato non supportato: carica foto JPEG, HEIC, PNG o WebP"
		);
	}
	if (file.size > L.originalMaxBytes) {
		throw new UploadError("La foto supera i 30 MB");
	}

	let decoded: DecodedImage;
	try {
		decoded = await decodeImage(file);
	} catch {
		throw new UploadError(
			contentType === "image/heic" || contentType === "image/heif"
				? "Questo browser non legge le foto HEIC: caricala dall'iPhone o da Safari"
				: "Non riesco a leggere questa foto"
		);
	}

	try {
		const previewCanvas = scaledCanvas(
			decoded.source,
			decoded.width,
			decoded.height,
			L.previewSide
		);
		const thumbCanvas = scaledCanvas(
			previewCanvas,
			previewCanvas.width,
			previewCanvas.height,
			L.thumbSide
		);
		let preview = await toJpeg(previewCanvas, 0.85);
		if (preview.size > L.previewMaxBytes)
			preview = await toJpeg(previewCanvas, 0.7);
		const thumb = await toJpeg(thumbCanvas, 0.8);
		// Su iPhone la memoria dei canvas si libera solo azzerandoli
		for (const canvas of [previewCanvas, thumbCanvas]) {
			canvas.width = 0;
			canvas.height = 0;
		}
		return {
			contentType,
			width: decoded.width,
			height: decoded.height,
			preview,
			thumb,
		};
	} finally {
		decoded.release();
	}
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
	let response: Response;
	try {
		response = await fetch(url, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
			// Una richiesta bloccata conta come errore di rete e si riprova
			signal: AbortSignal.timeout(45_000),
		});
	} catch {
		throw new UploadError(NETWORK_ERROR);
	}
	const data = await response.json().catch(() => ({}));
	if (!response.ok) {
		throw new HttpError(
			response.status,
			data.error ?? "Caricamento non riuscito"
		);
	}
	return data as T;
}

// PUT su R2 con avanzamento. Se la rete si blocca per 90 secondi si riprova.
function putBlob(
	target: UploadTarget,
	body: Blob,
	onProgress: (loaded: number) => void
): Promise<void> {
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		let watchdog: ReturnType<typeof setTimeout>;
		const resetWatchdog = () => {
			clearTimeout(watchdog);
			watchdog = setTimeout(() => xhr.abort(), 90_000);
		};

		xhr.open("PUT", target.url);
		for (const [name, value] of Object.entries(target.headers)) {
			xhr.setRequestHeader(name, value);
		}
		xhr.upload.onprogress = (event) => {
			resetWatchdog();
			onProgress(event.loaded);
		};
		xhr.onload = () => {
			clearTimeout(watchdog);
			if (xhr.status >= 200 && xhr.status < 300) resolve();
			else reject(new HttpError(xhr.status, "Caricamento non riuscito"));
		};
		xhr.onerror = xhr.onabort = () => {
			clearTimeout(watchdog);
			reject(new UploadError(NETWORK_ERROR));
		};
		resetWatchdog();
		xhr.send(body);
	});
}

// Nuovi tentativi solo per errori di rete o del server, non per i rifiuti
async function withRetry<T>(task: () => Promise<T>, attempts = 3): Promise<T> {
	for (let attempt = 1; ; attempt++) {
		try {
			return await task();
		} catch (error) {
			const retryable = !(error instanceof HttpError) || error.status >= 500;
			if (!retryable || attempt >= attempts) throw error;
			await new Promise((r) => setTimeout(r, 1500 * attempt));
		}
	}
}

export async function uploadPhoto(
	file: File,
	uploaderName: string,
	callbacks: {
		onPrepared: (thumbUrl: string) => void;
		onProgress: (fraction: number) => void;
	}
): Promise<GalleryItem> {
	const prepared = await preparePhoto(file);
	callbacks.onPrepared(URL.createObjectURL(prepared.thumb));

	const request: UploadRequest = {
		uploaderName,
		originalName: file.name,
		contentType: prepared.contentType,
		size: file.size,
		width: prepared.width,
		height: prepared.height,
		previewSize: prepared.preview.size,
		thumbSize: prepared.thumb.size,
	};
	const { id, uploads } = await withRetry(() =>
		postJson<UploadResponse>("/api/galleria/upload", request)
	);

	const bodies = {
		thumb: prepared.thumb,
		preview: prepared.preview,
		original: file,
	};
	const totalBytes = prepared.thumb.size + prepared.preview.size + file.size;
	let sentBytes = 0;
	for (const target of uploads) {
		const body = bodies[target.part];
		await withRetry(() =>
			putBlob(target, body, (loaded) =>
				callbacks.onProgress((sentBytes + loaded) / totalBytes)
			)
		);
		sentBytes += body.size;
	}
	callbacks.onProgress(1);

	const { photo } = await withRetry(() =>
		postJson<{ photo: GalleryItem }>("/api/galleria/conferma", { id })
	);
	return photo;
}
