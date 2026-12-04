import { Heart, Mail, Phone } from "lucide-react";
import { WEDDING } from "@/lib/wedding";
import { Ornament } from "./SectionHeading";

const ContactSection = () => (
	<section id="contatti" className="border-t border-line bg-garden px-4 pb-14 pt-20 text-center">
		<div className="mx-auto max-w-3xl">
			<h2 className="font-serif text-4xl font-medium text-ink">Altre domande?</h2>
			<p className="mt-3 text-lg text-ink-soft">
				Non hai trovato la risposta che cercavi? Non esitare a contattarci!
			</p>

			<div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
				<a href={`mailto:${WEDDING.email}`} className="btn-outline">
					<Mail className="h-4 w-4 text-gold" aria-hidden="true" />
					{WEDDING.email}
				</a>
				<a href={WEDDING.phoneHref} className="btn-outline">
					<Phone className="h-4 w-4 text-gold" aria-hidden="true" />
					{WEDDING.phone}
				</a>
			</div>

			<Ornament className="mt-16" icon={Heart} />
			<p className="mt-4 font-script text-5xl text-ink">{WEDDING.couple}</p>
		</div>
	</section>
);

export default ContactSection;
