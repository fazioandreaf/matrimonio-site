import type { MetadataRoute } from "next";

// Le pagine restano raggiungibili dai crawler perché devono leggere il "noindex"
// (meta tag e header X-Robots-Tag): un Disallow le terrebbe comunque nei risultati.
export default function robots(): MetadataRoute.Robots {
	return {
		rules: { userAgent: "*", disallow: "/api/" },
	};
}
