import { Clock, MapPin } from "lucide-react";
import { WEDDING } from "@/lib/wedding";
import { SectionHeading } from "./SectionHeading";

const events = [
	{
		time: "17:30",
		title: "Cerimonia",
		description: "Trovate il vostro posto a sedere nel bosco",
	},
	{
		time: "18:30",
		title: "Aperitivo",
		description: "Un momento di convivialità, brindisi e foto",
	},
	{
		time: "20:00",
		title: "Cena",
		description: "Cena immersa nel bosco sotto le luci",
	},
];

// Una card per momento della giornata, come nel sito originale
const EventsSection = () => (
	<section id="events" className="bg-garden px-4 py-20 md:py-28">
		<div className="mx-auto max-w-4xl">
			<SectionHeading eyebrow={WEDDING.dateLong} title="Programma" />

			<ol className="space-y-6 md:space-y-8">
				{events.map(({ time, title, description }, index) => (
					<li key={title} className="card p-6">
						<div className="flex items-center gap-3">
							<span
								className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-glow/40 bg-glow/20 text-sm font-bold text-gold md:h-12 md:w-12 md:text-lg"
								aria-hidden="true"
							>
								{index + 1}
							</span>
							<h3 className="font-serif text-2xl font-medium text-ink md:text-3xl">
								{title}
							</h3>
						</div>

						<p className="mt-4 text-ink-soft">{description}</p>

						<div className="mt-4 grid gap-3 text-ink-soft sm:grid-cols-3">
							<p className="flex items-center gap-2">
								<Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
								<time>{time}</time>
							</p>
							<p className="flex items-center gap-2">
								<MapPin className="h-5 w-5 shrink-0" aria-hidden="true" />
								{WEDDING.venue}
							</p>
						</div>
					</li>
				))}
			</ol>
		</div>
	</section>
);

export default EventsSection;
