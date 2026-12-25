"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const sections = [
	{ href: "#events", label: "Programma" },
	{ href: "#dresscode", label: "Dress code" },
	{ href: "#faq", label: "FAQ" },
	{ href: "#gift", label: "Regalo" },
];

export default function Navigation() {
	const [isOpen, setIsOpen] = useState(false);
	// In home le ancore scorrono la pagina; dalle altre pagine riportano alla home
	const home = usePathname() === "/" ? "" : "/";
	const links = [
		...sections.map(({ href, label }) => ({ href: `${home}${href}`, label })),
		{ href: "/galleria", label: "Foto" },
	];

	useEffect(() => {
		if (!isOpen) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") setIsOpen(false);
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [isOpen]);

	const close = () => setIsOpen(false);

	return (
		<header className="fixed inset-x-0 top-0 z-50 border-b border-line/70 bg-paper/90 backdrop-blur-md">
			<nav
				className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4"
				aria-label="Sezioni del sito"
			>
				<a
					href={`${home}#home`}
					className="whitespace-nowrap font-script text-3xl text-ink"
					onClick={close}
				>
					Andrea &amp; Giuliana
				</a>

				<ul className="hidden items-center gap-7 whitespace-nowrap text-sm text-ink-soft lg:flex">
					{links.map(({ href, label }) => (
						<li key={href}>
							<a href={href} className="transition-colors hover:text-ink">
								{label}
							</a>
						</li>
					))}
					<li>
						<a href={`${home}#rsvp`} className="btn-primary px-5 py-2 text-sm">
							Conferma la presenza
						</a>
					</li>
				</ul>

				<button
					type="button"
					className="-mr-2 rounded-full p-2 text-ink lg:hidden"
					aria-expanded={isOpen}
					aria-controls="mobile-menu"
					aria-label={isOpen ? "Chiudi il menu" : "Apri il menu"}
					onClick={() => setIsOpen((open) => !open)}
				>
					{isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
				</button>
			</nav>

			{isOpen && (
				<div
					id="mobile-menu"
					className="border-t border-line bg-paper px-4 pb-5 shadow-lg lg:hidden"
					style={{ animation: "menu-in 0.2s ease-out" }}
				>
					<ul className="flex flex-col py-2">
						{links.map(({ href, label }) => (
							<li key={href}>
								<a
									href={href}
									onClick={close}
									className="block border-b border-line/60 py-3.5 font-serif text-2xl text-ink"
								>
									{label}
								</a>
							</li>
						))}
					</ul>
					<a
						href={`${home}#rsvp`}
						onClick={close}
						className="btn-primary mt-3 w-full"
					>
						Conferma la presenza
					</a>
				</div>
			)}
		</header>
	);
}
