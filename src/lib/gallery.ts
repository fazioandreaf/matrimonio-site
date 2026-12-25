import {
	createHash,
	createHmac,
	randomUUID,
	timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import type { Photo } from "@/generated/prisma/client";
import { presignDisplayUrl, r2Config, type R2Config } from "@/lib/r2";
import type { GalleryItem } from "@/lib/galleryShared";

// Accesso alla galleria:
// - invitati: codice condiviso (GALLERY_CODE), anche dentro il link del QR code
// - sposi: ADMIN_PASSWORD, per nascondere o eliminare qualsiasi foto
// I cookie contengono un HMAC derivato dal segreto, non il segreto stesso:
// cambiando codice o password i vecchi cookie smettono di funzionare.

const COOKIE = {
	guest: "galleria_ospite",
	admin: "galleria_sposi",
	device: "galleria_dispositivo",
} as const;

const DAY = 24 * 60 * 60;
const UUID_PATTERN =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// "Andrea & Giuliana 2027" e "andreagiuliana2027" valgono uguale
export const normalizeCode = (code: string) =>
	code
		.normalize("NFKD")
		.toLowerCase()
		.replace(/[^a-z0-9]/g, "");

const token = (secret: string, purpose: string) =>
	createHmac("sha256", secret).update(purpose).digest("hex");

export function safeEqual(a: string, b: string): boolean {
	const hash = (s: string) => createHash("sha256").update(s).digest();
	return timingSafeEqual(hash(a), hash(b));
}

function guestToken(): string | null {
	const code = normalizeCode(process.env.GALLERY_CODE ?? "");
	return code ? token(code, "galleria-ospite-v1") : null;
}

function adminToken(): string | null {
	const password = process.env.ADMIN_PASSWORD ?? "";
	return password ? token(password, "galleria-sposi-v1") : null;
}

export function galleryConfig(): R2Config | null {
	return guestToken() ? r2Config() : null;
}

export interface GalleryAccess {
	guest: boolean;
	admin: boolean;
	deviceId: string | null;
}

export async function getGalleryAccess(): Promise<GalleryAccess> {
	const jar = await cookies();
	const guest = guestToken();
	const admin = adminToken();
	const isAdmin =
		admin !== null && safeEqual(jar.get(COOKIE.admin)?.value ?? "", admin);
	const isGuest =
		isAdmin ||
		(guest !== null && safeEqual(jar.get(COOKIE.guest)?.value ?? "", guest));
	const device = jar.get(COOKIE.device)?.value ?? "";
	return {
		guest: isGuest,
		admin: isAdmin,
		deviceId: UUID_PATTERN.test(device) ? device : null,
	};
}

const cookieOptions = (maxAge: number) => ({
	httpOnly: true,
	secure: process.env.NODE_ENV === "production",
	sameSite: "lax" as const,
	path: "/",
	maxAge,
});

export function grantGuest(request: NextRequest, response: NextResponse) {
	const value = guestToken();
	if (value)
		response.cookies.set(COOKIE.guest, value, cookieOptions(365 * DAY));
	if (!UUID_PATTERN.test(request.cookies.get(COOKIE.device)?.value ?? "")) {
		response.cookies.set(
			COOKIE.device,
			randomUUID(),
			cookieOptions(2 * 365 * DAY)
		);
	}
}

export function grantAdmin(request: NextRequest, response: NextResponse) {
	const value = adminToken();
	if (value) response.cookies.set(COOKIE.admin, value, cookieOptions(30 * DAY));
	grantGuest(request, response);
}

export function revokeAdmin(response: NextResponse) {
	response.cookies.set(COOKIE.admin, "", cookieOptions(0));
}

// Corpo JSON con limite di dimensione; null se non valido
export async function readJsonBody(
	request: NextRequest,
	maxBytes: number
): Promise<Record<string, unknown> | null> {
	const text = await request.text();
	if (text.length > maxBytes) return null;
	try {
		const body: unknown = JSON.parse(text);
		return typeof body === "object" && body !== null && !Array.isArray(body)
			? (body as Record<string, unknown>)
			: null;
	} catch {
		return null;
	}
}

// Risposta più lenta ai tentativi sbagliati: rende inutile provare a indovinare
export const slowDown = () => new Promise((r) => setTimeout(r, 1000));

export const photoKeys = (
	photo: Pick<Photo, "originalKey" | "previewKey" | "thumbKey">
) => [photo.originalKey, photo.previewKey, photo.thumbKey];

export function toGalleryItem(
	config: R2Config,
	photo: Photo,
	access: GalleryAccess
): GalleryItem {
	return {
		id: photo.id,
		uploaderName: photo.uploaderName,
		width: photo.width,
		height: photo.height,
		createdAt: photo.createdAt.toISOString(),
		hidden: photo.status === "HIDDEN",
		mine: access.deviceId !== null && photo.deviceId === access.deviceId,
		thumbUrl: presignDisplayUrl(config, photo.thumbKey),
		previewUrl: presignDisplayUrl(config, photo.previewKey),
		originalUrl: presignDisplayUrl(config, photo.originalKey),
	};
}

// Riconosce il formato dai primi byte del file, senza fidarsi del nome
export function detectImageType(bytes: Uint8Array): string | null {
	const ascii = (from: number, to: number) =>
		String.fromCharCode(...bytes.subarray(from, to));
	if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
		return "image/jpeg";
	if (ascii(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
	if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
	if (ascii(4, 8) === "ftyp") {
		const brand = ascii(8, 12);
		if (["heic", "heix", "hevc", "hevx", "heim", "heis"].includes(brand))
			return "image/heic";
		if (["mif1", "msf1", "heif"].includes(brand)) return "image/heif";
	}
	return null;
}

// HEIC e HEIF sono la stessa famiglia: alcuni iPhone dichiarano l'uno e salvano l'altro
export const sameImageFamily = (a: string | null, b: string) => {
	const family = (t: string) => (t === "image/heif" ? "image/heic" : t);
	return a !== null && family(a) === family(b);
};
