"use client";

import { Loader2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GalleryItem } from "@/lib/galleryShared";
import CoupleAccess from "./CoupleAccess";
import Lightbox from "./Lightbox";
import Uploader from "./Uploader";

interface PageResponse {
	photos: GalleryItem[];
	nextCursor: string | null;
	total: number | null;
}

// Gli URL delle foto valgono almeno un'ora: dopo 45 minuti si ricarica l'elenco
const REFRESH_AFTER_MS = 45 * 60 * 1000;

type PageResult =
	| { kind: "ok"; data: PageResponse }
	| { kind: "unauthorized" }
	| { kind: "error" };

async function requestPage(cursor: string | null): Promise<PageResult> {
	try {
		const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
		const response = await fetch(`/api/galleria/foto${query}`, {
			cache: "no-store",
		});
		if (response.status === 401) return { kind: "unauthorized" };
		if (!response.ok) return { kind: "error" };
		return { kind: "ok", data: await response.json() };
	} catch {
		return { kind: "error" };
	}
}

export default function Gallery({ isAdmin }: { isAdmin: boolean }) {
	const router = useRouter();
	const [photos, setPhotos] = useState<GalleryItem[]>([]);
	const [nextCursor, setNextCursor] = useState<string | null>(null);
	const [total, setTotal] = useState<number | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [openIndex, setOpenIndex] = useState<number | null>(null);

	const loadingRef = useRef(true);
	const fetchedAtRef = useRef(0);
	const sentinelRef = useRef<HTMLDivElement>(null);

	const applyPage = useCallback(
		(cursor: string | null, result: PageResult) => {
			loadingRef.current = false;
			setLoading(false);
			if (result.kind === "unauthorized") {
				// Codice cambiato o cookie scaduto: si torna alla richiesta del codice
				router.refresh();
				return;
			}
			if (result.kind === "error") {
				setError(
					"Non riesco a caricare le foto. Controlla la connessione e riprova."
				);
				return;
			}
			const { data } = result;
			if (cursor) {
				setPhotos((current) => {
					const known = new Set(current.map((p) => p.id));
					return [...current, ...data.photos.filter((p) => !known.has(p.id))];
				});
			} else {
				setPhotos(data.photos);
				setOpenIndex(null);
				fetchedAtRef.current = Date.now();
			}
			setNextCursor(data.nextCursor);
			if (data.total !== null) setTotal(data.total);
			setError("");
		},
		[router]
	);

	const load = useCallback(
		(cursor: string | null) => {
			if (loadingRef.current) return;
			loadingRef.current = true;
			setLoading(true);
			void requestPage(cursor).then((result) => applyPage(cursor, result));
		},
		[applyPage]
	);

	// Prima pagina, e di nuovo quando si entra o si esce dall'area sposi
	useEffect(() => {
		let active = true;
		loadingRef.current = true;
		void requestPage(null).then((result) => {
			if (active) applyPage(null, result);
		});
		return () => {
			active = false;
		};
	}, [applyPage, isAdmin]);

	useEffect(() => {
		const onVisible = () => {
			if (
				document.visibilityState === "visible" &&
				Date.now() - fetchedAtRef.current > REFRESH_AFTER_MS
			) {
				load(null);
			}
		};
		document.addEventListener("visibilitychange", onVisible);
		return () => document.removeEventListener("visibilitychange", onVisible);
	}, [load]);

	// Scorrimento infinito
	useEffect(() => {
		const sentinel = sentinelRef.current;
		if (!sentinel || !nextCursor) return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries[0].isIntersecting) load(nextCursor);
			},
			{ rootMargin: "600px" }
		);
		observer.observe(sentinel);
		return () => observer.disconnect();
	}, [nextCursor, load]);

	const handleUploaded = useCallback((photo: GalleryItem) => {
		setPhotos((current) => [
			photo,
			...current.filter((p) => p.id !== photo.id),
		]);
		setTotal((current) => (current ?? 0) + 1);
		setOpenIndex((current) => (current === null ? null : current + 1));
	}, []);

	const handleDelete = async (photo: GalleryItem) => {
		if (!window.confirm("Eliminare questa foto? Non si può annullare.")) return;
		const response = await fetch(`/api/galleria/foto/${photo.id}`, {
			method: "DELETE",
		}).catch(() => null);
		if (!response?.ok) {
			window.alert("Non sono riuscito a eliminare la foto, riprova.");
			return;
		}
		const index = photos.findIndex((p) => p.id === photo.id);
		const remaining = photos.filter((p) => p.id !== photo.id);
		setPhotos(remaining);
		setTotal((current) => (current === null ? null : Math.max(0, current - 1)));
		setOpenIndex(
			remaining.length === 0 ? null : Math.min(index, remaining.length - 1)
		);
	};

	const handleToggleHidden = async (photo: GalleryItem) => {
		const response = await fetch(`/api/galleria/foto/${photo.id}`, {
			method: "PATCH",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ hidden: !photo.hidden }),
		}).catch(() => null);
		if (!response?.ok) {
			window.alert("Operazione non riuscita, riprova.");
			return;
		}
		const { photo: updated }: { photo: GalleryItem } = await response.json();
		setPhotos((current) =>
			current.map((p) => (p.id === updated.id ? updated : p))
		);
	};

	return (
		<div className="space-y-12">
			<Uploader onUploaded={handleUploaded} />

			<div>
				<div className="mb-4 flex items-center justify-between gap-4">
					<p className="eyebrow">
						{total === null ? " " : total === 1 ? "1 foto" : `${total} foto`}
					</p>
					<button
						type="button"
						onClick={() => load(null)}
						className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
					>
						<RefreshCw className="h-4 w-4" aria-hidden="true" />
						Aggiorna
					</button>
				</div>

				{photos.length === 0 && !loading && !error && (
					<p className="card p-8 text-center font-serif text-xl text-ink-soft">
						Ancora nessuna foto: carica la prima!
					</p>
				)}

				<ul className="grid grid-cols-3 gap-1 sm:grid-cols-4 sm:gap-2 lg:grid-cols-6">
					{photos.map((photo, index) => (
						<li key={photo.id}>
							<button
								type="button"
								onClick={() => setOpenIndex(index)}
								className="group relative block aspect-square w-full overflow-hidden rounded-md bg-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
								aria-label={`Apri la foto di ${photo.uploaderName}`}
							>
								{/* eslint-disable-next-line @next/next/no-img-element -- URL firmati di R2, niente ottimizzazione di Vercel */}
								<img
									src={photo.thumbUrl}
									alt=""
									loading="lazy"
									decoding="async"
									className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${photo.hidden ? "opacity-40" : ""}`}
								/>
								{photo.hidden && (
									<span className="absolute inset-x-0 bottom-0 bg-ink/75 py-0.5 text-center text-[10px] uppercase tracking-wider text-white">
										Nascosta
									</span>
								)}
							</button>
						</li>
					))}
				</ul>

				<div ref={sentinelRef} aria-hidden="true" />

				{loading && (
					<p className="flex items-center justify-center gap-2 py-8 text-ink-soft">
						<Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
						Carico le foto…
					</p>
				)}
				{error && !loading && (
					<div
						role="alert"
						className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-center text-red-800"
					>
						{error}{" "}
						<button
							type="button"
							className="underline underline-offset-4"
							onClick={() => load(null)}
						>
							Riprova
						</button>
					</div>
				)}
				{nextCursor && !loading && !error && (
					<div className="mt-8 text-center">
						<button
							type="button"
							className="btn-outline"
							onClick={() => load(nextCursor)}
						>
							Mostra altre foto
						</button>
					</div>
				)}
			</div>

			<CoupleAccess isAdmin={isAdmin} />

			{openIndex !== null && photos[openIndex] && (
				<Lightbox
					photos={photos}
					index={openIndex}
					isAdmin={isAdmin}
					onIndexChange={setOpenIndex}
					onClose={() => setOpenIndex(null)}
					onDelete={handleDelete}
					onToggleHidden={handleToggleHidden}
				/>
			)}
		</div>
	);
}
