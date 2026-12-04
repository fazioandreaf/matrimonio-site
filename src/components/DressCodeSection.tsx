import { Check } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const dressCodeItems = [
	{
		category: "Donne",
		title: "Elegante ma comodo",
		description: "Abito da giorno o tailleur",
		tips: ["Evita tacchi troppo alti", "Porta una giacchettina"],
	},
	{
		category: "Uomini",
		title: "Smart casual",
		description: "Camicia o giacca con pantalone",
		tips: ["Occhiali da sole", "Puoi levare la cravatta"],
	},
];

const DressCodeSection = () => (
	<section id="dresscode" className="bg-garden px-4 py-20 md:py-28">
		<div className="mx-auto max-w-4xl">
			<SectionHeading
				eyebrow="Cerimonia civile"
				title="Dress code"
				intro="Il nostro matrimonio sarà una celebrazione intima ed accogliente. Vogliamo che tu ti senta comodo e a tuo agio in un ambiente rilassato ma elegante."
			/>

			<div className="grid gap-6 md:grid-cols-2">
				{dressCodeItems.map(({ category, title, description, tips }) => (
					<article key={category} className="card p-8 text-center">
						<p className="eyebrow">{category}</p>
						<h3 className="mt-2 font-serif text-3xl font-medium text-ink">{title}</h3>
						<p className="mt-2 text-ink-soft">{description}</p>
						<ul className="mx-auto mt-6 w-fit space-y-2 text-left">
							{tips.map((tip) => (
								<li key={tip} className="flex items-start gap-2 text-ink-soft">
									<Check
										className="mt-0.5 h-4 w-4 shrink-0 text-primary-soft"
										aria-hidden="true"
									/>
									{tip}
								</li>
							))}
						</ul>
					</article>
				))}
			</div>

			<div className="mt-12 text-center">
				<p className="font-serif text-3xl text-ink">
					L&apos;importante è essere te stesso!
				</p>
				<p className="mx-auto mt-3 max-w-2xl leading-relaxed text-ink-soft">
					Queste sono solo indicazioni per aiutarti a scegliere. L&apos;importante è
					che tu ti senta a tuo agio e felice di condividere con noi questo
					momento speciale.
				</p>
			</div>
		</div>
	</section>
);

export default DressCodeSection;
