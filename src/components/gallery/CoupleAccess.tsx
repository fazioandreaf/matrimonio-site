"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Accesso discreto per gli sposi, in fondo alla galleria
export default function CoupleAccess({ isAdmin }: { isAdmin: boolean }) {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [password, setPassword] = useState("");
	const [sending, setSending] = useState(false);
	const [error, setError] = useState("");

	const login = async (event: React.FormEvent) => {
		event.preventDefault();
		setSending(true);
		setError("");
		const response = await fetch("/api/galleria/sposi", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ password }),
		}).catch(() => null);
		setSending(false);
		if (response?.ok) {
			setPassword("");
			setOpen(false);
			router.refresh();
		} else {
			const data = await response?.json().catch(() => ({}));
			setError(data?.error ?? "Connessione assente, riprova");
		}
	};

	const logout = async () => {
		await fetch("/api/galleria/sposi", { method: "DELETE" }).catch(() => null);
		router.refresh();
	};

	if (isAdmin) {
		return (
			<p className="text-center text-sm text-ink-soft">
				Sei nell&apos;area sposi: puoi nascondere o eliminare qualsiasi foto.{" "}
				<button
					type="button"
					onClick={logout}
					className="underline underline-offset-4 hover:text-ink"
				>
					Esci
				</button>
			</p>
		);
	}

	if (!open) {
		return (
			<p className="text-center">
				<button
					type="button"
					onClick={() => setOpen(true)}
					className="text-xs text-ink-soft/70 underline-offset-4 hover:underline"
				>
					Area sposi
				</button>
			</p>
		);
	}

	return (
		<form
			onSubmit={login}
			className="mx-auto flex max-w-sm flex-col gap-3 sm:flex-row"
		>
			<label htmlFor="couple-password" className="sr-only">
				Password degli sposi
			</label>
			<input
				id="couple-password"
				type="password"
				value={password}
				onChange={(e) => setPassword(e.target.value)}
				autoComplete="current-password"
				placeholder="Password degli sposi"
				className="flex-1 rounded-lg border border-line bg-white/80 px-4 py-2.5 text-ink focus:border-primary-soft focus:outline-none focus:ring-2 focus:ring-primary-soft/30"
				required
			/>
			<button type="submit" className="btn-primary py-2.5" disabled={sending}>
				Entra
			</button>
			{error && (
				<p role="alert" className="text-sm text-red-800 sm:basis-full">
					{error}
				</p>
			)}
		</form>
	);
}
