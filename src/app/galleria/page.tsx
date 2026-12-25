import type { Metadata } from "next";
import { Camera } from "lucide-react";
import AccessGate from "@/components/gallery/AccessGate";
import Gallery from "@/components/gallery/Gallery";
import { SectionHeading } from "@/components/SectionHeading";
import { galleryConfig, getGalleryAccess } from "@/lib/gallery";
import { WEDDING } from "@/lib/wedding";

export const metadata: Metadata = {
	title: `Foto · ${WEDDING.couple}`,
};

// Galleria privata: la vede solo chi ha il codice (o il link del QR code)
export default async function GalleriaPage({
	searchParams,
}: {
	searchParams: Promise<{ codice?: string | string[] }>;
}) {
	const { codice } = await searchParams;
	const enabled = galleryConfig() !== null;
	const access = enabled ? await getGalleryAccess() : null;

	return (
		<section className="bg-garden min-h-[calc(100vh-4rem)] px-4 py-16 md:py-20">
			<div className="mx-auto max-w-6xl">
				<SectionHeading
					as="h1"
					eyebrow={WEDDING.dateLong}
					title="Le vostre foto"
					intro="Caricate le foto che avete scattato e guardate quelle degli altri invitati"
				/>

				{!access ? (
					<div className="card mx-auto max-w-md p-8 text-center">
						<Camera className="mx-auto h-8 w-8 text-gold" aria-hidden="true" />
						<p className="mt-3 font-serif text-2xl text-ink">
							La galleria aprirà a breve
						</p>
					</div>
				) : access.guest ? (
					<Gallery isAdmin={access.admin} />
				) : (
					<AccessGate initialCode={typeof codice === "string" ? codice : ""} />
				)}
			</div>
		</section>
	);
}
