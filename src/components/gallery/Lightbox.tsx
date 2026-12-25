"use client";

import {
	ChevronLeft,
	ChevronRight,
	Download,
	Eye,
	EyeOff,
	Trash2,
	X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import type { GalleryItem } from "@/lib/galleryShared";

interface LightboxProps {
	photos: GalleryItem[];
	index: number;
	isAdmin: boolean;
	onIndexChange: (index: number) => void;
	onClose: () => void;
	onDelete: (photo: GalleryItem) => void;
	onToggleHidden: (photo: GalleryItem) => void;
}

const actionClass =
	"inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-sm text-white transition hover:bg-white/10";

export default function Lightbox({
	photos,
	index,
	isAdmin,
	onIndexChange,
	onClose,
	onDelete,
	onToggleHidden,
}: LightboxProps) {
	const photo = photos[index];
	const hasPrevious = index > 0;
	const hasNext = index < photos.length - 1;
	const closeRef = useRef<HTMLButtonElement>(null);
	const touchStartX = useRef<number | null>(null);

	// Blocca lo scroll della pagina e porta il focus nella finestra
	useEffect(() => {
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		closeRef.current?.focus();
		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, []);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
			if (event.key === "ArrowLeft" && hasPrevious) onIndexChange(index - 1);
			if (event.key === "ArrowRight" && hasNext) onIndexChange(index + 1);
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [index, hasPrevious, hasNext, onClose, onIndexChange]);

	// Precarica le foto vicine per scorrere senza attese
	useEffect(() => {
		for (const neighbour of [photos[index - 1], photos[index + 1]]) {
			if (neighbour) new Image().src = neighbour.previewUrl;
		}
	}, [index, photos]);

	if (!photo) return null;

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label={`Foto di ${photo.uploaderName}`}
			className="fixed inset-0 z-[60] flex flex-col bg-black/95 text-white"
			onTouchStart={(e) => {
				touchStartX.current = e.touches[0].clientX;
			}}
			onTouchEnd={(e) => {
				if (touchStartX.current === null) return;
				const deltaX = e.changedTouches[0].clientX - touchStartX.current;
				touchStartX.current = null;
				if (deltaX > 60 && hasPrevious) onIndexChange(index - 1);
				if (deltaX < -60 && hasNext) onIndexChange(index + 1);
			}}
		>
			<div className="flex items-center justify-between gap-3 px-4 py-3">
				<p className="truncate text-sm text-white/80">
					Foto di <span className="text-white">{photo.uploaderName}</span>
					{photo.hidden && " · nascosta agli invitati"}
				</p>
				<button
					ref={closeRef}
					type="button"
					onClick={onClose}
					className="-mr-2 rounded-full p-2 hover:bg-white/10"
					aria-label="Chiudi"
				>
					<X className="h-6 w-6" />
				</button>
			</div>

			<div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
				{/* eslint-disable-next-line @next/next/no-img-element -- URL firmati di R2, niente ottimizzazione di Vercel */}
				<img
					key={photo.id}
					src={photo.previewUrl}
					alt={`Foto di ${photo.uploaderName}`}
					className="max-h-full max-w-full select-none object-contain"
					draggable={false}
				/>
				{hasPrevious && (
					<button
						type="button"
						onClick={() => onIndexChange(index - 1)}
						className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 hover:bg-black/60"
						aria-label="Foto precedente"
					>
						<ChevronLeft className="h-7 w-7" />
					</button>
				)}
				{hasNext && (
					<button
						type="button"
						onClick={() => onIndexChange(index + 1)}
						className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/40 p-2 hover:bg-black/60"
						aria-label="Foto successiva"
					>
						<ChevronRight className="h-7 w-7" />
					</button>
				)}
			</div>

			<div className="flex flex-wrap items-center justify-center gap-3 px-4 py-4">
				{/* Il file originale ha Content-Disposition: attachment, quindi si scarica */}
				<a
					href={photo.originalUrl}
					className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink"
				>
					<Download className="h-4 w-4" aria-hidden="true" />
					Scarica originale
				</a>
				{isAdmin && (
					<button
						type="button"
						className={actionClass}
						onClick={() => onToggleHidden(photo)}
					>
						{photo.hidden ? (
							<Eye className="h-4 w-4" aria-hidden="true" />
						) : (
							<EyeOff className="h-4 w-4" aria-hidden="true" />
						)}
						{photo.hidden ? "Mostra di nuovo" : "Nascondi"}
					</button>
				)}
				{(isAdmin || photo.mine) && (
					<button
						type="button"
						className={actionClass}
						onClick={() => onDelete(photo)}
					>
						<Trash2 className="h-4 w-4" aria-hidden="true" />
						Elimina
					</button>
				)}
			</div>
		</div>
	);
}
