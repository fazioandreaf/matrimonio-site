import type { Metadata } from "next";
import { Allura, Cormorant, Montserrat } from "next/font/google";
import "./globals.css";
import Navigation from "@/components/Navigation";

const sans = Montserrat({
	variable: "--font-sans-loaded",
	subsets: ["latin"],
	display: "swap",
});

const serif = Cormorant({
	variable: "--font-serif-loaded",
	subsets: ["latin"],
	display: "swap",
});

const script = Allura({
	variable: "--font-script-loaded",
	subsets: ["latin"],
	weight: "400",
	display: "swap",
});

export const metadata: Metadata = {
	title: "Andrea & Giuliana",
	description: "Condividi con noi i momenti più belli del nostro matrimonio",
	robots: {
		index: false,
		follow: false,
		nocache: true,
		googleBot: { index: false, follow: false, noimageindex: true },
	},
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
	return (
		<html lang="it">
			<body
				className={`${sans.variable} ${serif.variable} ${script.variable} antialiased min-h-screen`}
			>
				<Navigation />
				<main className="pt-16">{children}</main>
			</body>
		</html>
	);
};

export default RootLayout;
