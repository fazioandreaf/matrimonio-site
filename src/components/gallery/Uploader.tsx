"use client";

import {
	Camera,
	Check,
	Loader2,
	RotateCcw,
	TriangleAlert,
	X,
} from "lucide-react";
import {
	useCallback,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import type { GalleryItem } from "@/lib/galleryShared";
import { GALLERY_LIMITS } from "@/lib/galleryShared";
import { UploadError, uploadPhoto } from "./upload";

type Status = "waiting" | "preparing" | "uploading" | "done" | "error";

interface QueueItem {
	id: string;
	file: File;
	status: Status;
	progress: number;
	error?: string;
	thumbUrl?: string;
}

// Nome di chi carica, ricordato sul dispositivo
const NAME_KEY = "galleria-nome";
const nameListeners = new Set<() => void>();
const subscribeName = (listener: () => void) => {
	nameListeners.add(listener);
	window.addEventListener("storage", listener);
	return () => {
		nameListeners.delete(listener);
		window.removeEventListener("storage", listener);
	};
};
const readName = () => localStorage.getItem(NAME_KEY) ?? "";
const saveName = (name: string) => {
	localStorage.setItem(NAME_KEY, name);
	nameListeners.forEach((listener) => listener());
};

const inputClass =
	"w-full rounded-lg border border-line bg-white/80 px-4 py-3 text-ink placeholder:text-ink-soft/60 transition focus:border-primary-soft focus:outline-none focus:ring-2 focus:ring-primary-soft/30";

// Una foto caricata resta nell'elenco giusto il tempo di vedere la spunta:
// subito dopo compare nella galleria qui sotto
const DONE_VISIBLE_MS = 1500;

const statusLabel: Record<Status, string> = {
	waiting: "In attesa",
	preparing: "Preparo la foto…",
	uploading: "Caricamento",
	done: "Caricata",
	error: "Non caricata",
};

export default function Uploader({
	onUploaded,
}: {
	onUploaded: (photo: GalleryItem) => void;
}) {
	// null finché non si legge il nome salvato (sul server non c'è)
	const name = useSyncExternalStore(subscribeName, readName, () => null);
	const [editingName, setEditingName] = useState(false);
	const [nameDraft, setNameDraft] = useState("");
	const [queue, setQueue] = useState<QueueItem[]>([]);
	// Foto di questo giro già caricate e tolte dall'elenco
	const [doneRemoved, setDoneRemoved] = useState(0);
	const [dragOver, setDragOver] = useState(false);

	const inputRef = useRef<HTMLInputElement>(null);
	const queueRef = useRef<QueueItem[]>([]);
	const runningRef = useRef(false);
	const nameRef = useRef("");
	const onUploadedRef = useRef(onUploaded);
	const timersRef = useRef(new Set<ReturnType<typeof setTimeout>>());

	useEffect(() => {
		nameRef.current = name ?? "";
		onUploadedRef.current = onUploaded;
	}, [name, onUploaded]);

	const commit = useCallback((items: QueueItem[]) => {
		queueRef.current = items;
		setQueue(items);
	}, []);

	const patch = useCallback(
		(id: string, changes: Partial<QueueItem>) =>
			commit(
				queueRef.current.map((item) =>
					item.id === id ? { ...item, ...changes } : item
				)
			),
		[commit]
	);

	const dropDone = useCallback(
		(id: string) => {
			const item = queueRef.current.find((i) => i.id === id);
			if (item?.status !== "done") return;
			if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
			commit(queueRef.current.filter((i) => i.id !== id));
			setDoneRemoved((count) => count + 1);
		},
		[commit]
	);

	// Una foto alla volta: con il 4G del ricevimento è la scelta più affidabile
	const run = useCallback(async () => {
		if (runningRef.current) return;
		runningRef.current = true;
		try {
			for (;;) {
				const next = queueRef.current.find((item) => item.status === "waiting");
				if (!next) break;
				patch(next.id, { status: "preparing", progress: 0, error: undefined });
				try {
					const photo = await uploadPhoto(next.file, nameRef.current, {
						onPrepared: (thumbUrl) =>
							patch(next.id, { status: "uploading", thumbUrl }),
						onProgress: (progress) => patch(next.id, { progress }),
					});
					patch(next.id, { status: "done", progress: 1 });
					onUploadedRef.current(photo);
					const timer = setTimeout(() => {
						timersRef.current.delete(timer);
						dropDone(next.id);
					}, DONE_VISIBLE_MS);
					timersRef.current.add(timer);
				} catch (error) {
					patch(next.id, {
						status: "error",
						error:
							error instanceof UploadError
								? error.message
								: "Caricamento non riuscito",
					});
				}
			}
		} finally {
			runningRef.current = false;
		}
	}, [patch, dropDone]);

	const addFiles = (files: FileList | null) => {
		if (!files?.length) return;
		const added = Array.from(files).map((file) => ({
			id: crypto.randomUUID(),
			file,
			status: "waiting" as const,
			progress: 0,
		}));
		const idle = !queueRef.current.some((item) =>
			["waiting", "preparing", "uploading"].includes(item.status)
		);
		let current = queueRef.current;
		if (idle) {
			// Nuovo giro: si riparte da zero con il conteggio
			timersRef.current.forEach(clearTimeout);
			timersRef.current.clear();
			current.forEach(
				(item) =>
					item.status === "done" &&
					item.thumbUrl &&
					URL.revokeObjectURL(item.thumbUrl)
			);
			current = current.filter((item) => item.status !== "done");
			setDoneRemoved(0);
		}
		commit([...current, ...added]);
		void run();
	};

	const retry = (id: string) => {
		patch(id, { status: "waiting", error: undefined });
		void run();
	};

	const remove = (id: string) => {
		const item = queueRef.current.find((i) => i.id === id);
		if (item?.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
		commit(queueRef.current.filter((i) => i.id !== id));
	};

	const busy = queue.some((item) =>
		["waiting", "preparing", "uploading"].includes(item.status)
	);
	const doneCount =
		doneRemoved + queue.filter((item) => item.status === "done").length;
	const errorCount = queue.filter((item) => item.status === "error").length;
	const totalCount = doneRemoved + queue.length;

	// Avvisa se si chiude la pagina con foto ancora da caricare
	useEffect(() => {
		if (!busy) return;
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [busy]);

	useEffect(() => {
		const timers = timersRef.current;
		return () => {
			timers.forEach(clearTimeout);
			queueRef.current.forEach(
				(item) => item.thumbUrl && URL.revokeObjectURL(item.thumbUrl)
			);
		};
	}, []);

	const submitName = (event: React.FormEvent) => {
		event.preventDefault();
		const clean = nameDraft.replace(/\s+/g, " ").trim();
		if (!clean) return;
		saveName(clean.slice(0, GALLERY_LIMITS.uploaderNameMax));
		setEditingName(false);
	};

	if (name === null) {
		return <div className="card h-40 animate-pulse" aria-hidden="true" />;
	}

	if (!name || editingName) {
		return (
			<form onSubmit={submitName} className="card mx-auto max-w-md p-6 md:p-8">
				<label
					htmlFor="uploader-name"
					className="mb-2 block font-serif text-2xl text-ink"
				>
					Come ti chiami?
				</label>
				<p className="mb-4 text-sm text-ink-soft">
					Lo scriviamo sotto le foto che carichi.
				</p>
				<input
					id="uploader-name"
					className={inputClass}
					value={nameDraft}
					onChange={(e) => setNameDraft(e.target.value)}
					maxLength={GALLERY_LIMITS.uploaderNameMax}
					autoComplete="name"
					placeholder="Nome e cognome"
					required
				/>
				<div className="mt-4 flex gap-3">
					<button type="submit" className="btn-primary flex-1">
						Continua
					</button>
					{editingName && (
						<button
							type="button"
							className="btn-outline"
							onClick={() => setEditingName(false)}
						>
							Annulla
						</button>
					)}
				</div>
			</form>
		);
	}

	return (
		<div
			className={`card p-6 text-center transition md:p-8 ${dragOver ? "ring-2 ring-primary-soft" : ""}`}
			onDragOver={(e) => {
				e.preventDefault();
				setDragOver(true);
			}}
			onDragLeave={() => setDragOver(false)}
			onDrop={(e) => {
				e.preventDefault();
				setDragOver(false);
				addFiles(e.dataTransfer.files);
			}}
		>
			<input
				ref={inputRef}
				type="file"
				accept="image/*,.heic,.heif"
				multiple
				className="hidden"
				onChange={(e) => {
					addFiles(e.target.files);
					e.target.value = "";
				}}
			/>
			<button
				type="button"
				className="btn-primary"
				onClick={() => inputRef.current?.click()}
			>
				<Camera className="h-5 w-5" aria-hidden="true" />
				Carica le tue foto
			</button>
			<p className="mt-4 text-sm text-ink-soft">
				A qualità originale, fino a 30 MB per foto. Caricate come{" "}
				<strong className="font-medium text-ink">{name}</strong> ·{" "}
				<button
					type="button"
					className="underline underline-offset-4 hover:text-ink"
					onClick={() => {
						setNameDraft(name);
						setEditingName(true);
					}}
				>
					cambia
				</button>
			</p>

			{totalCount > 0 && (
				<div className="mt-6 text-left">
					{!busy && errorCount === 0 ? (
						<p
							aria-live="polite"
							className={`flex items-center justify-center gap-2 text-sm text-ink ${queue.length > 0 ? "mb-3" : ""}`}
						>
							<Check className="h-4 w-4 text-primary-soft" aria-hidden="true" />
							{doneCount === 1
								? "Fatto: 1 foto caricata"
								: `Fatto: ${doneCount} foto caricate`}
						</p>
					) : (
						<p aria-live="polite" className="mb-3 text-sm text-ink-soft">
							{doneCount} di {totalCount} caricate
							{errorCount > 0 &&
								(errorCount === 1
									? " · 1 non riuscita"
									: ` · ${errorCount} non riuscite`)}
							{busy && " · non chiudere la pagina"}
						</p>
					)}
					<ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
						{queue.map((item) => (
							<li
								key={item.id}
								className="flex items-center gap-3 rounded-lg border border-line bg-white/60 p-2"
							>
								<div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-mint">
									{item.thumbUrl && (
										// eslint-disable-next-line @next/next/no-img-element -- anteprima locale (blob:)
										<img
											src={item.thumbUrl}
											alt=""
											className="h-full w-full object-cover"
										/>
									)}
								</div>
								<div className="min-w-0 flex-1">
									<p className="truncate text-sm text-ink">{item.file.name}</p>
									{item.status === "error" ? (
										<p className="text-xs text-red-800">{item.error}</p>
									) : (
										<div className="mt-1 flex items-center gap-2">
											<div className="h-1.5 flex-1 overflow-hidden rounded-full bg-mint">
												<div
													className="h-full rounded-full bg-primary-soft transition-[width] duration-300"
													style={{
														width: `${Math.round(item.progress * 100)}%`,
													}}
												/>
											</div>
											<span className="w-24 shrink-0 text-right text-xs text-ink-soft">
												{item.status === "uploading"
													? `${Math.round(item.progress * 100)}%`
													: statusLabel[item.status]}
											</span>
										</div>
									)}
								</div>
								<div className="shrink-0">
									{item.status === "done" && (
										<Check
											className="h-5 w-5 text-primary-soft"
											aria-label="Caricata"
										/>
									)}
									{(item.status === "preparing" ||
										item.status === "uploading") && (
										<Loader2
											className="h-5 w-5 animate-spin text-ink-soft"
											aria-hidden="true"
										/>
									)}
									{item.status === "error" && (
										<span className="flex items-center gap-1">
											<TriangleAlert
												className="h-4 w-4 text-red-800"
												aria-hidden="true"
											/>
											<button
												type="button"
												className="rounded-full p-1.5 text-ink hover:bg-mint"
												onClick={() => retry(item.id)}
												aria-label={`Riprova ${item.file.name}`}
											>
												<RotateCcw className="h-4 w-4" />
											</button>
										</span>
									)}
									{(item.status === "waiting" || item.status === "error") && (
										<button
											type="button"
											className="rounded-full p-1.5 text-ink-soft hover:bg-mint"
											onClick={() => remove(item.id)}
											aria-label={`Togli ${item.file.name}`}
										>
											<X className="h-4 w-4" />
										</button>
									)}
								</div>
							</li>
						))}
					</ul>
				</div>
			)}
		</div>
	);
}
