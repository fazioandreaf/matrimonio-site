import { Car, ChevronDown, Clock, Shirt, Utensils } from "lucide-react";
import { MapsLink } from "./MapsLink";
import { SectionHeading } from "./SectionHeading";

const faqs = [
	{
		question: "A che ora inizia la cerimonia?",
		answer:
			"La cerimonia civile inizierà alle 17:30 presso Borgata Baldazza. Ti consigliamo di arrivare con almeno 15 minuti di anticipo per trovare posto e goderti l'atmosfera.",
		icon: Clock,
	},
	{
		question: "Come posso raggiungere la location?",
		answer:
			"Borgata Baldazza si trova in Contrada Baldazza SNC, 95015 Linguaglossa CT. C'è parcheggio gratuito disponibile.",
		icon: Car,
		showMaps: true,
	},
	{
		question: "Cosa devo indossare?",
		answer:
			"Il dress code è Casual Elegante ma sentiti libera/o di indossare quello che ti rappresenta di più. Considera che siamo ad alta quota dove può fare fresco, in un ambiente totalmente aperto con terreno naturale.",
		icon: Shirt,
	},
	{
		question: "C'è un menu vegetariano/vegano/celiaco disponibile?",
		answer:
			"Sì, abbiamo opzioni per tutte le esigenze alimentari. Quando confermi la tua presenza tramite RSVP, rispondi \"Sì\" alla domanda sulle esigenze alimentari e indica allergie, intolleranze o preferenze nel campo che compare.",
		icon: Utensils,
	},
];

const FAQSection = () => (
	<section id="faq" className="bg-garden px-4 py-20 md:py-28">
		<div className="mx-auto max-w-3xl">
			<SectionHeading eyebrow="Info utili" title="Domande frequenti" />

			<div className="space-y-3">
				{faqs.map(({ question, answer, icon: Icon, showMaps }) => (
					<details key={question} className="card group overflow-hidden">
						<summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-5 md:px-6 [&::-webkit-details-marker]:hidden">
							<Icon className="h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
							<span className="flex-1 font-medium text-ink">{question}</span>
							<ChevronDown
								className="h-5 w-5 shrink-0 text-ink-soft transition-transform group-open:rotate-180"
								aria-hidden="true"
							/>
						</summary>
						<div className="px-5 pb-6 pl-14 leading-relaxed text-ink-soft md:px-6 md:pl-15">
							<p>{answer}</p>
							{showMaps && (
								<MapsLink className="mt-3 inline-block font-medium text-primary underline underline-offset-4 hover:text-primary-hover">
									Apri le indicazioni su Google Maps
								</MapsLink>
							)}
						</div>
					</details>
				))}
			</div>
		</div>
	</section>
);

export default FAQSection;
