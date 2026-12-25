import { NextRequest, NextResponse } from "next/server";
import {
	grantAdmin,
	readJsonBody,
	revokeAdmin,
	safeEqual,
	slowDown,
} from "@/lib/gallery";

// Accesso degli sposi: possono nascondere o eliminare qualsiasi foto
export async function POST(request: NextRequest) {
	const expected = process.env.ADMIN_PASSWORD ?? "";
	if (!expected) {
		return NextResponse.json(
			{ error: "Area sposi non configurata" },
			{ status: 503 }
		);
	}

	const body = await readJsonBody(request, 1024);
	const password = typeof body?.password === "string" ? body.password : "";
	if (!password || !safeEqual(password, expected)) {
		await slowDown();
		return NextResponse.json({ error: "Password errata" }, { status: 401 });
	}

	const response = NextResponse.json({ ok: true });
	grantAdmin(request, response);
	return response;
}

export async function DELETE() {
	const response = NextResponse.json({ ok: true });
	revokeAdmin(response);
	return response;
}
