"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export const CopyIbanButton = ({ iban }: { iban: string }) => {
	const [copied, setCopied] = useState(false);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(iban);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			// Clipboard non disponibile: l'IBAN resta selezionabile a mano
		}
	};

	return (
		<button type="button" onClick={copy} className="btn-primary mt-6">
			{copied ? (
				<>
					<Check className="h-5 w-5" aria-hidden="true" />
					Copiato!
				</>
			) : (
				<>
					<Copy className="h-5 w-5" aria-hidden="true" />
					Copia IBAN
				</>
			)}
		</button>
	);
};
