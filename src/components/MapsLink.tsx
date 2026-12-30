import { MAPS_URL } from "@/lib/wedding";

interface MapsLinkProps {
	className?: string;
	children: React.ReactNode;
}

// Deve restare un link normale: con window.open + geolocalizzazione la scheda restava vuota.
// La posizione di partenza la trova Google Maps da solo.
export const MapsLink = ({ className, children }: MapsLinkProps) => (
	<a
		href={MAPS_URL}
		target="_blank"
		rel="noopener noreferrer"
		className={className}
	>
		{children}
	</a>
);
