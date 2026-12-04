"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

const ScrollToTop = () => {
	const [isVisible, setIsVisible] = useState(false);

	useEffect(() => {
		const hero = document.getElementById("home");
		if (!hero) return;

		// Il bottone compare quando l'hero esce dallo schermo
		const observer = new IntersectionObserver(([entry]) =>
			setIsVisible(!entry.isIntersecting)
		);
		observer.observe(hero);
		return () => observer.disconnect();
	}, []);

	return (
		<a
			href="#home"
			aria-label="Torna su"
			tabIndex={isVisible ? 0 : -1}
			aria-hidden={!isVisible}
			className={`fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow-lg transition-all duration-300 hover:bg-primary-hover ${
				isVisible
					? "translate-y-0 opacity-100"
					: "pointer-events-none translate-y-6 opacity-0"
			}`}
		>
			<ArrowUp className="h-5 w-5" aria-hidden="true" />
		</a>
	);
};

export default ScrollToTop;
