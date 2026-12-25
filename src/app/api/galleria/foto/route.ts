import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { galleryConfig, getGalleryAccess, toGalleryItem } from "@/lib/gallery";
import { GALLERY_LIMITS as L } from "@/lib/galleryShared";

// Elenco delle foto, dalla più recente, a pagine. Gli sposi vedono anche
// quelle nascoste.
export async function GET(request: NextRequest) {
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

	const cursor = request.nextUrl.searchParams.get("cursor");
	const where = access.admin
		? { status: { in: ["VISIBLE" as const, "HIDDEN" as const] } }
		: { status: "VISIBLE" as const };

	const [photos, total] = await Promise.all([
		prisma.photo.findMany({
			where,
			orderBy: [{ createdAt: "desc" }, { id: "desc" }],
			take: L.pageSize + 1,
			...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
		}),
		// Il totale serve solo alla prima pagina
		cursor ? Promise.resolve(null) : prisma.photo.count({ where }),
	]);

	const hasMore = photos.length > L.pageSize;
	const page = hasMore ? photos.slice(0, L.pageSize) : photos;
	return NextResponse.json(
		{
			photos: page.map((photo) => toGalleryItem(config, photo, access)),
			nextCursor: hasMore ? page[page.length - 1].id : null,
			total,
		},
		{ headers: { "Cache-Control": "private, no-store" } }
	);
}
