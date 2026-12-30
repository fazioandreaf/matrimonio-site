// Dati del matrimonio usati in più sezioni
export const WEDDING = {
	couple: "Andrea & Giuliana",
	dateLong: "Domenica 13 giugno 2027",
	time: "17:30",
	venue: "Borgata Baldazza",
	town: "Linguaglossa (CT)",
	address: "Contrada Baldazza SNC, 95015 Linguaglossa CT",
	email: "fazioandrea.f@gmail.com",
	phone: "+39 340 309 3977",
	phoneHref: "tel:+393403093977",
	calendarFile: "/calendar.ics",
	calendarDownloadName: "matrimonio-13-giugno-2027.ics",
};

// Tappa intermedia per far seguire agli ospiti la strada giusta
const MAPS_WAYPOINT =
	"Giap - Servizi e Gestioni Zenit srl, SS120 km 206.343 dir. Nord-Ovest, 95015 Linguaglossa CT";
const MAPS_DESTINATION =
	"Borgata Baldazza, Contrada Baldazza SNC, 95015 Linguaglossa CT";

// Senza "origin" Google Maps parte dalla posizione dell'ospite.
// https://developers.google.com/maps/documentation/urls/get-started#directions-action
export const MAPS_URL = `https://www.google.com/maps/dir/?${new URLSearchParams(
	{
		api: "1",
		waypoints: MAPS_WAYPOINT,
		destination: MAPS_DESTINATION,
		travelmode: "driving",
	}
)}`;
