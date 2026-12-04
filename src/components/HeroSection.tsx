import { getImageProps } from "next/image";
import { Calendar, Heart, MapPin } from "lucide-react";
import { WEDDING } from "@/lib/wedding";
import { MapsButton } from "./MapsButton";

const alt =
	"Illustrazione ad acquerello: un bambino e una volpe su un piccolo pianeta guardano la luna e una rosa";

// Card in vetro crema con bordo dorato animato: chiare come la carta del disegno, testo marrone come il resto del sito
const glassCard =
	"hero-animated-border group relative flex flex-col items-center rounded-lg bg-[rgb(255_250_238/0.74)] px-3 py-3 text-center shadow-xl backdrop-blur-lg transition-all duration-300 hover:bg-[rgb(255_250_238/0.9)] active:scale-[0.98]";
const cardTitle =
	"mb-1 flex items-center justify-center gap-2 font-script text-2xl text-amber-700";
const cardText = "text-sm leading-snug text-ink";
// L'azione è sempre visibile (prima su desktop compariva solo al passaggio del mouse)
const cardAction =
	"mt-auto pt-2 text-xs text-amber-700 underline underline-offset-2 group-hover:text-ink";

const HeroSection = () => {
	// Art direction: il browser scarica solo l'illustrazione adatta allo schermo
	const {
		props: { srcSet: desktopSrcSet },
	} = getImageProps({
		alt,
		src: "/hero-desktop.jpg",
		width: 1080,
		height: 1238,
		sizes: "66vw",
		quality: 80,
	});
	const { props: mobileImage } = getImageProps({
		alt,
		src: "/hero-mobile.jpg",
		width: 1024,
		height: 1536,
		sizes: "100vw",
		quality: 80,
		loading: "eager",
		fetchPriority: "high",
	});

	return (
		<section
			id="home"
			className="relative isolate flex h-[calc(100svh-4rem)] min-h-[560px] overflow-hidden bg-[#f8f1e1] lg:h-auto lg:min-h-[calc(100svh-4rem)]"
		>
			{/* Su mobile l'illustrazione fa da sfondo a tutto schermo; su desktop sta a sinistra e sfuma nel colore della carta */}
			<picture>
				<source media="(min-width: 1024px)" srcSet={desktopSrcSet} sizes="66vw" />
				<img
					{...mobileImage}
					alt={alt}
					className="absolute inset-0 -z-10 h-full w-full object-cover object-center lg:w-[66%] lg:[mask-image:linear-gradient(to_right,#000_80%,transparent)]"
				/>
			</picture>

			<div className="flex w-full flex-col items-center justify-end gap-3 px-4 pb-6 lg:ml-[62%] lg:w-[38%] lg:justify-between lg:gap-10 lg:px-8 lg:py-14">
				<div className="sr-only text-center font-script text-stone-900 lg:not-sr-only lg:flex lg:flex-1 lg:flex-col lg:justify-center [text-shadow:0_3px_4px_rgb(0_0_0/0.3)]">
					<p className="text-4xl xl:text-5xl">Ci sposiamo!</p>
					{/* Nomi sempre su una riga: la dimensione segue la larghezza della colonna (circa 7 volte il corpo del testo) */}
					<h1 className="mt-6 whitespace-nowrap text-[length:clamp(2.5rem,calc(5.1vw_-_0.55rem),5rem)] leading-[1.15]">
						Andrea &amp; Giuliana
					</h1>
					<p className="mt-8 text-4xl xl:text-5xl">13 Giugno 2027</p>
					<p className="mt-3 text-3xl xl:text-4xl">ore {WEDDING.time}</p>
					<p className="mt-3 text-3xl xl:text-4xl">{WEDDING.venue}</p>
				</div>

				<div className="grid w-full max-w-sm grid-cols-2 gap-3">
					<a
						href={WEDDING.calendarFile}
						download={WEDDING.calendarDownloadName}
						className={glassCard}
					>
						<span className={cardTitle}>
							<Calendar className="h-5 w-5" aria-hidden="true" />
							Data
						</span>
						<span className={cardText}>
							Domenica
							<br />
							13 giugno 2027
							<br />
							ore {WEDDING.time}
						</span>
						<span className={cardAction}>Salva nel calendario</span>
					</a>

					<MapsButton className={`${glassCard} cursor-pointer`}>
						<span className={cardTitle}>
							<MapPin className="h-5 w-5" aria-hidden="true" />
							Luogo
						</span>
						<span className={cardText}>
							{WEDDING.venue}
							<br />
							{WEDDING.town}
						</span>
						<span className={cardAction}>Apri le indicazioni</span>
					</MapsButton>

					<a href="#rsvp" className="btn-primary col-span-2 shadow-xl">
						<Heart className="h-4 w-4" aria-hidden="true" />
						Conferma la presenza
					</a>
				</div>
			</div>
		</section>
	);
};

export default HeroSection;
