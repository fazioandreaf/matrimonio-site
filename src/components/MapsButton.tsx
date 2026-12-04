"use client";

import { MAPS_DESTINATION, MAPS_WAYPOINT } from "@/lib/wedding";

interface MapsButtonProps {
	className?: string;
	children: React.ReactNode;
}

// Apre Google Maps con il percorso dalla posizione dell'ospite, passando per la tappa intermedia
export const MapsButton = ({ className, children }: MapsButtonProps) => {
	const openMaps = () => {
		const fallbackUrl = `https://www.google.com/maps/dir//${MAPS_WAYPOINT}/${MAPS_DESTINATION}`;

		// La scheda va aperta subito, nel click: Safari blocca le finestre aperte dopo la geolocalizzazione
		const mapsWindow = window.open("about:blank", "_blank");
		const go = (url: string) => {
			if (mapsWindow) mapsWindow.location.href = url;
			else window.location.href = url;
		};

		if (!navigator.geolocation) {
			go(fallbackUrl);
			return;
		}

		navigator.geolocation.getCurrentPosition(
			({ coords }) =>
				go(
					`https://www.google.com/maps/dir/${coords.latitude},${coords.longitude}/${MAPS_WAYPOINT}/${MAPS_DESTINATION}`
				),
			() => go(fallbackUrl),
			{ timeout: 8000 }
		);
	};

	return (
		<button type="button" onClick={openMaps} className={className}>
			{children}
		</button>
	);
};
