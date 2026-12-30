import "./tsx-loader.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const { default: HeroSection } =
	await import("../src/components/HeroSection.tsx");
const { default: FAQSection } =
	await import("../src/components/FAQSection.tsx");

for (const [name, Section] of Object.entries({ HeroSection, FAQSection })) {
	test(`${name}: le indicazioni sono un link vero a Google Maps, con la tappa`, () => {
		const html = renderToStaticMarkup(createElement(Section));
		const links = [...html.matchAll(/<a\b[^>]*>/g)]
			.map(([tag]) => tag)
			.filter((tag) => tag.includes("google.com/maps"));

		// Un <a href> funziona ovunque; un bottone con window.open no (Safari, app in-browser)
		assert.equal(links.length, 1, "manca il link <a href> a Google Maps");
		assert.match(links[0], /target="_blank"/);

		const href = links[0].match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&");
		const url = new URL(href);
		assert.equal(url.origin + url.pathname, "https://www.google.com/maps/dir/");
		assert.equal(url.searchParams.get("api"), "1");
		assert.equal(url.searchParams.get("travelmode"), "driving");

		// Prima la tappa sulla SS120, poi Borgata Baldazza, partendo dalla posizione dell'ospite
		assert.equal(
			url.searchParams.get("waypoints"),
			"Giap - Servizi e Gestioni Zenit srl, SS120 km 206.343 dir. Nord-Ovest, 95015 Linguaglossa CT"
		);
		assert.equal(
			url.searchParams.get("destination"),
			"Borgata Baldazza, Contrada Baldazza SNC, 95015 Linguaglossa CT"
		);
		assert.equal(url.searchParams.has("origin"), false);
	});
}
