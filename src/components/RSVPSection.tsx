"use client";

import { useEffect, useRef, useState } from "react";
import {
	CheckCircle2,
	Frown,
	Heart,
	MessageSquare,
	PartyPopper,
	Users,
} from "lucide-react";
import { useGoogleReCaptcha } from "@google-recaptcha/react";
import { WEDDING } from "@/lib/wedding";
import { RecaptchaProvider } from "./RecaptchaProvider";
import { SectionHeading } from "./SectionHeading";

export interface RSVPFormData {
	name: string;
	email: string;
	guests: number;
	message: string;
	attending: boolean;
	hasDietaryRestrictions: boolean;
	dietaryRestrictions: string;
}

const initialFormData: RSVPFormData = {
	name: "",
	email: "",
	guests: 1,
	message: "",
	attending: true,
	hasDietaryRestrictions: false,
	dietaryRestrictions: "",
};

const inputClass =
	"w-full rounded-lg border border-line bg-white/80 px-4 py-3 text-ink placeholder:text-ink-soft/60 transition focus:border-primary-soft focus:outline-none focus:ring-2 focus:ring-primary-soft/30";
const labelClass = "mb-2 block text-sm font-medium text-ink";
const radioClass = "h-4 w-4 accent-primary";

interface RSVPFormProps {
	formData: RSVPFormData;
	setFormData: React.Dispatch<React.SetStateAction<RSVPFormData>>;
	onSubmitted: () => void;
}

const RSVPForm = ({ formData, setFormData, onSubmitted }: RSVPFormProps) => {
	const googleReCaptcha = useGoogleReCaptcha();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");

	const isRecaptchaReady = Boolean(googleReCaptcha?.executeV2Invisible);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsSubmitting(true);
		setError("");

		try {
			if (!googleReCaptcha?.executeV2Invisible) {
				throw new Error("reCAPTCHA non disponibile. Ricarica la pagina.");
			}

			const recaptchaToken =
				(await googleReCaptcha.executeV2Invisible()) as unknown as string;
			if (!recaptchaToken) {
				throw new Error("Errore nella verifica reCAPTCHA");
			}

			const response = await fetch("/api/rsvp", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ ...formData, recaptchaToken }),
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || "Errore durante l'invio della risposta");
			}

			onSubmitted();
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Si è verificato un errore. Riprova più tardi."
			);
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleChange = (
		e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
	) => {
		const { name, value } = e.target;
		setFormData((prev) => ({
			...prev,
			[name]: name === "guests" ? Number(value) || 1 : value,
		}));
	};

	return (
		<form onSubmit={handleSubmit} className="card space-y-7 p-6 md:p-10">
			<div>
				<label htmlFor="name" className={labelClass}>
					Nome e cognome *
				</label>
				<input
					type="text"
					id="name"
					name="name"
					required
					maxLength={100}
					autoComplete="name"
					value={formData.name}
					onChange={handleChange}
					className={inputClass}
					placeholder="Il tuo nome completo"
				/>
			</div>

			<div>
				<label htmlFor="email" className={labelClass}>
					Email *
				</label>
				<input
					type="email"
					id="email"
					name="email"
					required
					maxLength={254}
					autoComplete="email"
					value={formData.email}
					onChange={handleChange}
					className={inputClass}
					placeholder="la-tua-email@example.com"
				/>
			</div>

			<fieldset>
				<legend className={labelClass}>Parteciperai al nostro matrimonio? *</legend>
				<div className="grid gap-3 sm:grid-cols-2">
					<label className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-white/60 px-4 py-3 has-[:checked]:border-primary-soft has-[:checked]:bg-primary-soft/10">
						<input
							type="radio"
							name="attending"
							checked={formData.attending}
							onChange={() => setFormData((prev) => ({ ...prev, attending: true }))}
							className={radioClass}
						/>
						<span className="flex items-center gap-1.5 text-ink">
							Sì, parteciperò!
							<PartyPopper className="h-4 w-4 text-gold" aria-hidden="true" />
						</span>
					</label>
					<label className="flex cursor-pointer items-center gap-3 rounded-lg border border-line bg-white/60 px-4 py-3 has-[:checked]:border-primary-soft has-[:checked]:bg-primary-soft/10">
						<input
							type="radio"
							name="attending"
							checked={!formData.attending}
							onChange={() => setFormData((prev) => ({ ...prev, attending: false }))}
							className={radioClass}
						/>
						<span className="flex items-center gap-1.5 text-ink">
							Purtroppo non potrò esserci
							<Frown className="h-4 w-4 text-gold" aria-hidden="true" />
						</span>
					</label>
				</div>
			</fieldset>

			{formData.attending && (
				<div>
					<label htmlFor="guests" className={labelClass}>
						<Users className="mr-1 inline h-4 w-4 text-gold" aria-hidden="true" />
						Numero di ospiti (incluso te) *
					</label>
					<select
						id="guests"
						name="guests"
						required
						value={formData.guests}
						onChange={handleChange}
						className={inputClass}
					>
						{[1, 2, 3, 4, 5, 6].map((num) => (
							<option key={num} value={num}>
								{num} {num === 1 ? "persona" : "persone"}
							</option>
						))}
					</select>
				</div>
			)}

			{formData.attending && (
				<fieldset>
					<legend className={labelClass}>
						Hai esigenze alimentari particolari? (allergie, intolleranze, preferenze)
					</legend>
					<div className="space-y-2">
						<label className="flex cursor-pointer items-center gap-3 text-ink">
							<input
								type="radio"
								name="hasDietaryRestrictions"
								checked={!formData.hasDietaryRestrictions}
								onChange={() =>
									setFormData((prev) => ({
										...prev,
										hasDietaryRestrictions: false,
										dietaryRestrictions: "",
									}))
								}
								className={radioClass}
							/>
							No, nessuna esigenza particolare
						</label>
						<label className="flex cursor-pointer items-center gap-3 text-ink">
							<input
								type="radio"
								name="hasDietaryRestrictions"
								checked={formData.hasDietaryRestrictions}
								onChange={() =>
									setFormData((prev) => ({ ...prev, hasDietaryRestrictions: true }))
								}
								className={radioClass}
							/>
							Sì, ho esigenze alimentari
						</label>
					</div>

					{formData.hasDietaryRestrictions && (
						<div className="mt-4">
							<label htmlFor="dietaryRestrictions" className={labelClass}>
								Specifica le tue esigenze alimentari *
							</label>
							<textarea
								id="dietaryRestrictions"
								name="dietaryRestrictions"
								required
								maxLength={500}
								rows={3}
								value={formData.dietaryRestrictions}
								onChange={handleChange}
								className={`${inputClass} resize-none`}
								placeholder="Es: vegetariano, allergico ai frutti di mare, celiaco…"
							/>
						</div>
					)}
				</fieldset>
			)}

			<div>
				<label htmlFor="message" className={labelClass}>
					<MessageSquare className="mr-1 inline h-4 w-4 text-gold" aria-hidden="true" />
					Messaggio per gli sposi (opzionale)
				</label>
				<textarea
					id="message"
					name="message"
					rows={4}
					maxLength={2000}
					value={formData.message}
					onChange={handleChange}
					className={`${inputClass} resize-none`}
					placeholder="Scrivi un messaggio speciale per gli sposi…"
				/>
			</div>

			{error && (
				<p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
					{error}
				</p>
			)}

			<button
				type="submit"
				disabled={isSubmitting || !isRecaptchaReady}
				className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
			>
				{isSubmitting || !isRecaptchaReady ? (
					<span
						className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
						aria-hidden="true"
					/>
				) : (
					<Heart className="h-5 w-5" aria-hidden="true" />
				)}
				{isSubmitting ? "Invio in corso…" : isRecaptchaReady ? "Conferma la presenza" : "Caricamento…"}
			</button>

			<p className="text-center text-xs text-ink-soft">
				Questo sito è protetto da reCAPTCHA e si applicano le{" "}
				<a
					href="https://policies.google.com/privacy"
					target="_blank"
					rel="noopener noreferrer"
					className="underline hover:text-ink"
				>
					Norme sulla privacy
				</a>{" "}
				e i{" "}
				<a
					href="https://policies.google.com/terms"
					target="_blank"
					rel="noopener noreferrer"
					className="underline hover:text-ink"
				>
					Termini di servizio
				</a>{" "}
				di Google.
			</p>
		</form>
	);
};

const RSVPSection = () => {
	const sectionRef = useRef<HTMLElement>(null);
	const [loadRecaptcha, setLoadRecaptcha] = useState(false);
	const [formData, setFormData] = useState(initialFormData);
	const [isSubmitted, setIsSubmitted] = useState(false);

	// reCAPTCHA (~350 KB) si carica solo quando il form si avvicina allo schermo
	useEffect(() => {
		const section = sectionRef.current;
		if (loadRecaptcha || !section) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) setLoadRecaptcha(true);
			},
			{ rootMargin: "600px 0px" }
		);
		observer.observe(section);
		return () => observer.disconnect();
	}, [loadRecaptcha]);

	const form = (
		<RSVPForm
			formData={formData}
			setFormData={setFormData}
			onSubmitted={() => setIsSubmitted(true)}
		/>
	);

	return (
		<section
			ref={sectionRef}
			id="rsvp"
			className="bg-garden px-4 py-20 md:py-28"
			onFocusCapture={() => setLoadRecaptcha(true)}
		>
			<div className="mx-auto max-w-2xl">
				<SectionHeading
					eyebrow="RSVP"
					title="Conferma la tua presenza"
					intro="Aiutaci a organizzare al meglio la nostra giornata speciale"
				/>

				{isSubmitted ? (
					<div className="card p-8 text-center md:p-10">
						<CheckCircle2 className="mx-auto mb-5 h-14 w-14 text-primary-soft" aria-hidden="true" />
						<h3 className="font-serif text-3xl font-medium text-ink">
							Grazie per la tua risposta!
						</h3>
						<p className="mt-3 text-lg text-ink-soft">
							Abbiamo ricevuto la tua conferma. Non vediamo l&apos;ora di condividere
							con te questo momento speciale!
						</p>
						<p className="mt-6 rounded-lg border border-line bg-paper p-4 text-ink">
							{WEDDING.dateLong}, ore {WEDDING.time}
							<br />
							{WEDDING.venue} · {WEDDING.address}
						</p>
					</div>
				) : loadRecaptcha ? (
					<RecaptchaProvider>{form}</RecaptchaProvider>
				) : (
					form
				)}
			</div>
		</section>
	);
};

export default RSVPSection;
