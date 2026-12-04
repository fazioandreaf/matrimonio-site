import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Resend } from "resend";

// Limiti allineati al form in RSVPSection
const MAX_GUESTS = 6;
const MAX_BODY_BYTES = 16 * 1024;
const MAX_LENGTH = {
	name: 100,
	email: 254,
	message: 2000,
	dietaryRestrictions: 500,
	recaptchaToken: 5000,
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RSVPData {
	name: string;
	email: string;
	attending: boolean;
	guests: number;
	hasDietaryRestrictions: boolean;
	dietaryRestrictions: string | null;
	message: string | null;
	recaptchaToken: string;
}

type ValidationResult = { data: RSVPData } | { error: string };

function optionalText(value: unknown, maxLength: number): string | null | undefined {
	if (value === undefined || value === null) return null;
	if (typeof value !== "string") return undefined;
	const trimmed = value.trim();
	if (trimmed.length > maxLength) return undefined;
	return trimmed.length > 0 ? trimmed : null;
}

function parseGuests(value: unknown): number | null {
	// Il <select> del form invia il valore come stringa ("2")
	if (typeof value === "number") return Number.isInteger(value) ? value : null;
	if (typeof value === "string" && /^\d{1,2}$/.test(value)) return Number(value);
	return null;
}

function validateRSVP(body: unknown): ValidationResult {
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return { error: "Richiesta non valida" };
	}
	const input = body as Record<string, unknown>;

	const name = typeof input.name === "string" ? input.name.trim() : "";
	if (name.length === 0 || name.length > MAX_LENGTH.name) {
		return { error: "Inserisci nome e cognome (max 100 caratteri)" };
	}

	const email = typeof input.email === "string" ? input.email.trim() : "";
	if (email.length > MAX_LENGTH.email || !EMAIL_PATTERN.test(email)) {
		return { error: "Inserisci un indirizzo email valido" };
	}

	if (typeof input.attending !== "boolean") {
		return { error: "Indica se parteciperai" };
	}
	const attending = input.attending;

	let guests = 0;
	if (attending) {
		const parsed = parseGuests(input.guests);
		if (parsed === null || parsed < 1 || parsed > MAX_GUESTS) {
			return { error: `Il numero di ospiti deve essere tra 1 e ${MAX_GUESTS}` };
		}
		guests = parsed;
	}

	const hasDietaryRestrictions =
		attending && input.hasDietaryRestrictions === true;
	let dietaryRestrictions: string | null = null;
	if (hasDietaryRestrictions) {
		const text = optionalText(
			input.dietaryRestrictions,
			MAX_LENGTH.dietaryRestrictions
		);
		if (!text) {
			return {
				error: "Specifica le tue esigenze alimentari (max 500 caratteri)",
			};
		}
		dietaryRestrictions = text;
	}

	const message = optionalText(input.message, MAX_LENGTH.message);
	if (message === undefined) {
		return { error: "Il messaggio può contenere al massimo 2000 caratteri" };
	}

	const recaptchaToken = input.recaptchaToken;
	if (
		typeof recaptchaToken !== "string" ||
		recaptchaToken.length === 0 ||
		recaptchaToken.length > MAX_LENGTH.recaptchaToken
	) {
		return { error: "Token reCAPTCHA mancante" };
	}

	return {
		data: {
			name,
			email,
			attending,
			guests,
			hasDietaryRestrictions,
			dietaryRestrictions,
			message,
			recaptchaToken,
		},
	};
}

async function verifyRecaptcha(token: string): Promise<boolean> {
	try {
		const secretKey = process.env.GOOGLE_RECAPTCHA_SECRET_KEY;

		if (!secretKey) {
			console.error("GOOGLE_RECAPTCHA_SECRET_KEY non configurata");
			return false;
		}

		const response = await fetch(
			"https://www.google.com/recaptcha/api/siteverify",
			{
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
				},
				body: new URLSearchParams({ secret: secretKey, response: token }),
			}
		);

		const data = await response.json();
		return data.success === true;
	} catch (error) {
		console.error("Errore verifica reCAPTCHA:", error);
		return false;
	}
}

async function sendRSVPEmail(data: RSVPData) {
	const resend = new Resend(process.env.RESEND_API_KEY);

	const { data: emailData, error } = await resend.emails.send({
		from: "RSVP Matrimonio <onboarding@resend.dev>",
		to: ["fazioandrea.f@gmail.com"],
		subject: `RSVP - ${data.name}`,
		template: {
			id: "event-rsvp-confirmation",
			variables: {
				NAME: data.name,
				EMAIL: data.email,
				ATTENDING: data.attending ? "Sì" : "No",
				GUESTS: data.guests.toString(),
				DIETARY_RESTRICTIONS: data.dietaryRestrictions ?? "",
				MESSAGE: data.message ?? "",
			},
		},
	});

	if (error) {
		throw new Error(`Resend error: ${error.message}`);
	}

	return emailData;
}

export async function POST(request: NextRequest) {
	const contentLength = Number(request.headers.get("content-length") ?? 0);
	if (contentLength > MAX_BODY_BYTES) {
		return NextResponse.json(
			{ error: "Richiesta troppo grande" },
			{ status: 413 }
		);
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ error: "Richiesta non valida" }, { status: 400 });
	}

	const validation = validateRSVP(body);
	if ("error" in validation) {
		return NextResponse.json({ error: validation.error }, { status: 400 });
	}
	const data = validation.data;

	const isValidRecaptcha = await verifyRecaptcha(data.recaptchaToken);
	if (!isValidRecaptcha) {
		return NextResponse.json(
			{ error: "Verifica reCAPTCHA fallita. Riprova." },
			{ status: 400 }
		);
	}

	try {
		const result = await prisma.rSVP.create({
			data: {
				name: data.name,
				email: data.email,
				guests: data.guests,
				attending: data.attending,
				message: data.message,
				hasDietaryRestrictions: data.hasDietaryRestrictions,
				dietaryRestrictions: data.dietaryRestrictions,
			},
		});
		console.log("RSVP salvato con successo:", result.id);
	} catch (error) {
		console.error("Errore salvataggio RSVP:", error);
		return NextResponse.json(
			{ error: "Errore interno del server" },
			{ status: 500 }
		);
	}

	try {
		await sendRSVPEmail(data);
	} catch (emailError) {
		// Non bloccare la risposta anche se l'email fallisce
		console.error("Errore invio email RSVP:", emailError);
	}

	return NextResponse.json({
		success: true,
		message: "RSVP salvato con successo",
	});
}
