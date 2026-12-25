import { Sparkles, type LucideIcon } from "lucide-react";

export const Ornament = ({
	className = "",
	icon: Icon = Sparkles,
}: {
	className?: string;
	icon?: LucideIcon;
}) => (
	<div
		className={`flex items-center justify-center gap-3 text-gold ${className}`}
		aria-hidden="true"
	>
		<span className="h-px w-12 bg-gold/50" />
		<Icon className="h-4 w-4" />
		<span className="h-px w-12 bg-gold/50" />
	</div>
);

interface SectionHeadingProps {
	eyebrow?: string;
	title: string;
	intro?: string;
	as?: "h1" | "h2"; // h1 per le pagine a sé, come la galleria
}

export const SectionHeading = ({
	eyebrow,
	title,
	intro,
	as: Heading = "h2",
}: SectionHeadingProps) => (
	<header className="mb-10 text-center md:mb-14">
		{eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
		<Heading className="font-serif text-4xl font-medium text-ink md:text-5xl">
			{title}
		</Heading>
		<Ornament className="mt-4" />
		{intro && (
			<p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
				{intro}
			</p>
		)}
	</header>
);
