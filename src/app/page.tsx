import HeroSection from "@/components/HeroSection";
import EventsSection from "@/components/EventsSection";
import RSVPSection from "@/components/RSVPSection";
import DressCodeSection from "@/components/DressCodeSection";
import FAQSection from "@/components/FAQSection";
import GiftSection from "@/components/GiftSection";
import ContactSection from "@/components/ContactSection";
import ScrollToTop from "@/components/ScrollToTop";

// Componente server: nel browser arriva JavaScript solo per form RSVP, menu e pulsanti
const Home = () => (
	<>
		<HeroSection />
		<EventsSection />
		<RSVPSection />
		<DressCodeSection />
		<FAQSection />
		<GiftSection />
		<ContactSection />
		<ScrollToTop />
	</>
);

export default Home;
