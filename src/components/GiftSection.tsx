import { CopyIbanButton } from "./CopyIbanButton";
import { SectionHeading } from "./SectionHeading";

const iban = "IT92E0200809500000420788013";
const beneficiary = "Andrea Fazio";
// Gruppi da 4 caratteri, più facili da leggere e ricopiare
const ibanGroups = iban.match(/.{1,4}/g)?.join(" ") ?? iban;

const GiftSection = () => (
	<section id="gift" className="bg-garden px-4 py-20 md:py-28">
		<div className="mx-auto max-w-3xl">
			<SectionHeading
				eyebrow="Regalo"
				title="Luna di miele"
				intro="Se desiderate farci un dono, saremo felici di ricevere un contributo per il nostro futuro viaggio"
			/>

			<div className="card mx-auto max-w-xl p-8 text-center">
				<dl>
					<dt className="eyebrow">Intestatario</dt>
					<dd className="mt-1 font-serif text-2xl font-medium text-ink">
						{beneficiary}
					</dd>
					<dt className="eyebrow mt-6">IBAN</dt>
					<dd className="mt-2 break-all rounded-lg border border-line bg-paper px-4 py-3 font-mono text-base tracking-wide text-ink md:text-lg">
						{ibanGroups}
					</dd>
				</dl>
				<CopyIbanButton iban={iban} />
				<p className="mt-8 font-serif text-xl text-ink-soft">
					Grazie di cuore per il vostro pensiero!
				</p>
			</div>
		</div>
	</section>
);

export default GiftSection;
