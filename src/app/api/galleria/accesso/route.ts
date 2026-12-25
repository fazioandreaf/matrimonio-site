import { NextRequest, NextResponse } from "next/server";
import {
	galleryConfig,
	grantGuest,
	normalizeCode,
	readJsonBody,
	safeEqual,
	slowDown,
} from "@/lib/gallery";

// Gli invitati entrano con il codice della galleria
export async function POST(request: NextRequest) {
	if (!galleryConfig()) {
		return NextResponse.json(
			{ error: "La galleria non è ancora attiva" },
			{ status: 503 }
		);
	}

	const body = await readJsonBody(request, 1024);
	const code = typeof body?.code === "string" ? normalizeCode(body.code) : "";
	if (!code) {
		return NextResponse.json({ error: "Inserisci il codice" }, { status: 400 });
	}

	if (!safeEqual(code, normalizeCode(process.env.GALLERY_CODE ?? ""))) {
		await slowDown();
		return NextResponse.json({ error: "Codice non valido" }, { status: 401 });
	}

	const response = NextResponse.json({ ok: true });
	grantGuest(request, response);
	return response;
}
