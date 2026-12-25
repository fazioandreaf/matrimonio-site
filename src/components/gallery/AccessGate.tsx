"use client";

import { KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

// Richiesta del codice della galleria. Con il link del QR code
// (/galleria?codice=...) il codice viene inviato da solo.
export default function AccessGate({ initialCode }: { initialCode: string }) {
	const router = useRouter();
	const [code, setCode] = useState(initialCode);
	const [sending, setSending] = useState(Boolean(initialCode));
	const [error, setError] = useState("");
	const autoSubmitted = useRef(false);

	const submit = useCallback(
		async (value: string) => {
			const response = await fetch("/api/galleria/accesso", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ code: value }),
			}).catch(() => null);
			if (response?.ok) {
				// Toglie il codice dall'indirizzo e mostra la galleria
				router.replace("/galleria");
				router.refresh();
				return;
			}
			const data = await response?.json().catch(() => ({}));
			setError(data?.error ?? "Connessione assente, riprova");
			setSending(false);
		},
		[router]
	);

	useEffect(() => {
		if (!initialCode || autoSubmitted.current) return;
		autoSubmitted.current = true;
		void submit(initialCode);
	}, [initialCode, submit]);

	return (
		<form
			className="card mx-auto max-w-md p-8 text-center"
			onSubmit={(event) => {
				event.preventDefault();
				setSending(true);
				setError("");
				void submit(code);
			}}
		>
			<KeyRound className="mx-auto h-8 w-8 text-gold" aria-hidden="true" />
			<h2 className="mt-3 font-serif text-3xl font-medium text-ink">
				Entra nella galleria
			</h2>
			<p className="mt-2 text-ink-soft">
				Inserisci il codice che ti abbiamo dato per vedere e caricare le foto.
			</p>
			<label htmlFor="gallery-code" className="sr-only">
				Codice della galleria
			</label>
			<input
				id="gallery-code"
				value={code}
				onChange={(e) => setCode(e.target.value)}
				autoComplete="off"
				autoCapitalize="none"
				spellCheck={false}
				placeholder="Codice"
				className="mt-6 w-full rounded-lg border border-line bg-white/80 px-4 py-3 text-center text-lg tracking-wide text-ink placeholder:text-ink-soft/60 focus:border-primary-soft focus:outline-none focus:ring-2 focus:ring-primary-soft/30"
				required
			/>
			<button
				type="submit"
				className="btn-primary mt-4 w-full"
				disabled={sending}
			>
				{sending ? "Controllo…" : "Entra"}
			</button>
			{error && (
				<p role="alert" className="mt-4 text-sm text-red-800">
					{error}
				</p>
			)}
		</form>
	);
}
