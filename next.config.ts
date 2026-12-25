import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// reCAPTCHA: https://developers.google.com/recaptcha/docs/faq#im-using-content-security-policy-csp-on-my-website.-how-can-i-configure-it-to-work-with-recaptcha
// 'unsafe-inline' sugli script serve agli script inline di Next.js nelle pagine statiche.
// Galleria: il browser carica e mostra le foto direttamente da R2 (URL firmati).
// R2_ENDPOINT serve solo per provare la galleria con un R2 finto in locale.
const r2Origins = [
	"https://*.r2.cloudflarestorage.com",
	...(process.env.R2_ENDPOINT ? [new URL(process.env.R2_ENDPOINT).origin] : []),
].join(" ");

const contentSecurityPolicy = [
	"default-src 'self'",
	`script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/`,
	"style-src 'self' 'unsafe-inline'",
	`img-src 'self' data: blob: ${r2Origins}`,
	"font-src 'self'",
	`connect-src 'self' https://www.google.com/recaptcha/ ${r2Origins}`,
	"frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/",
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
	{ key: "Content-Security-Policy", value: contentSecurityPolicy },
	{ key: "X-Content-Type-Options", value: "nosniff" },
	{ key: "X-Frame-Options", value: "DENY" },
	{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
	{
		key: "Permissions-Policy",
		value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()",
	},
	// Il sito è per gli invitati: niente motori di ricerca
	{ key: "X-Robots-Tag", value: "noindex, nofollow, noimageindex" },
];

const nextConfig: NextConfig = {
	poweredByHeader: false,
	async headers() {
		return [{ source: "/:path*", headers: securityHeaders }];
	},
};

export default nextConfig;
