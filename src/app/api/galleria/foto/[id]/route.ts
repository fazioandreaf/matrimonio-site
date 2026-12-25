import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteObjects } from "@/lib/r2";
import {
	galleryConfig,
	getGalleryAccess,
	photoKeys,
	readJsonBody,
	toGalleryItem,
} from "@/lib/gallery";

type Context = { params: Promise<{ id: string }> };

// Elimina una foto: gli sposi qualsiasi, gli invitati solo le proprie
export async function DELETE(_request: NextRequest, { params }: Context) {
	const config = galleryConfig();
	if (!config) {
		return NextResponse.json(
			{ error: "La galleria non è ancora attiva" },
			{ status: 503 }
		);
	}
	const access = await getGalleryAccess();
	if (!access.guest) {
		return NextResponse.json(
			{ error: "Rientra nella galleria con il codice" },
			{ status: 401 }
		);
	}

	const { id } = await params;
	const photo = await prisma.photo.findUnique({ where: { id } });
	if (!photo) {
		return NextResponse.json({ error: "Foto non trovata" }, { status: 404 });
	}
	if (!access.admin && photo.deviceId !== access.deviceId) {
		return NextResponse.json(
			{ error: "Puoi eliminare solo le tue foto" },
			{ status: 403 }
		);
	}

	await deleteObjects(config, photoKeys(photo));
	await prisma.photo.delete({ where: { id } });
	return NextResponse.json({ ok: true });
}

// Nasconde o mostra di nuovo una foto (solo sposi)
export async function PATCH(request: NextRequest, { params }: Context) {
	const config = galleryConfig();
	if (!config) {
		return NextResponse.json(
			{ error: "La galleria non è ancora attiva" },
			{ status: 503 }
		);
	}
	const access = await getGalleryAccess();
	if (!access.admin) {
		return NextResponse.json(
			{ error: "Solo gli sposi possono farlo" },
			{ status: 403 }
		);
	}

	const body = await readJsonBody(request, 256);
	if (typeof body?.hidden !== "boolean") {
		return NextResponse.json(
			{ error: "Richiesta non valida" },
			{ status: 400 }
		);
	}

	const { id } = await params;
	const photo = await prisma.photo.findUnique({ where: { id } });
	if (!photo || photo.status === "PENDING") {
		return NextResponse.json({ error: "Foto non trovata" }, { status: 404 });
	}

	const updated = await prisma.photo.update({
		where: { id },
		data: { status: body.hidden ? "HIDDEN" : "VISIBLE" },
	});
	return NextResponse.json({ photo: toGalleryItem(config, updated, access) });
}
