// Regole della galleria condivise tra browser e server

export const GALLERY_LIMITS = {
	originalMaxBytes: 30 * 1024 * 1024, // foto originale
	previewMaxBytes: 3 * 1024 * 1024, // JPEG per sfogliare
	thumbMaxBytes: 400 * 1024, // JPEG per la griglia
	maxDimension: 20000, // px per lato
	previewSide: 2048, // lato lungo dell'anteprima
	thumbSide: 600, // lato lungo della miniatura
	photosPerDevice: 300,
	totalPhotos: 20000,
	totalBytes: 150 * 1024 ** 3,
	uploaderNameMax: 60,
	originalNameMax: 200,
	pageSize: 48,
} as const;

// Formati accettati per l'originale, con l'estensione del file salvato
export const ALLOWED_TYPES = {
	"image/jpeg": "jpg",
	"image/png": "png",
	"image/webp": "webp",
	"image/heic": "heic",
	"image/heif": "heif",
} as const;

export type AllowedType = keyof typeof ALLOWED_TYPES;

export const isAllowedType = (type: string): type is AllowedType =>
	Object.hasOwn(ALLOWED_TYPES, type);

// Foto come la vede il browser
export interface GalleryItem {
	id: string;
	uploaderName: string;
	width: number;
	height: number;
	createdAt: string;
	hidden: boolean;
	mine: boolean;
	thumbUrl: string;
	previewUrl: string;
	originalUrl: string; // scarica il file originale
}

export interface UploadRequest {
	uploaderName: string;
	originalName: string;
	contentType: AllowedType;
	size: number;
	width: number;
	height: number;
	previewSize: number;
	thumbSize: number;
}

export interface UploadTarget {
	part: "thumb" | "preview" | "original";
	url: string;
	headers: Record<string, string>; // da inviare identici con il PUT
}

export interface UploadResponse {
	id: string;
	uploads: UploadTarget[];
}
