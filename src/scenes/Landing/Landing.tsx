import type { PlatformStats } from "@/actions/landing";
import ContinueWatching from "@/components/Progress/ContinueWatching";
import { ScienceDivider } from "@/components/ui/Section";
import type { LandingPage } from "@prisma/client";
import AboutSection from "./components/AboutSection";
import ContactUs from "./components/ContactUs";
import FeaturesSection from "./components/FeaturesSection";
import Hero from "./components/Header";
import VideoSection from "./components/VideoSection";

/** Server-composed landing page; each section is a small client leaf. */
export default function Landing({
	data,
	stats = null,
}: {
	data: LandingPage | null;
	stats?: PlatformStats | null;
}) {
	return (
		<>
			<section id='home' aria-label='المقدمة'>
				<Hero
					headerTitle={data?.headerTitle}
					headerSubtitle={data?.headerSubtitle}
					headerImage={data?.headerImage}
					stats={stats}
				/>
			</section>
			<ScienceDivider />
			<FeaturesSection />
			{data?.landingVideoId ? (
				<VideoSection videoId={data.landingVideoId} />
			) : null}
			<AboutSection
				aboutTitle={data?.aboutTitle}
				aboutSubtitle={data?.aboutSubtitle}
				aboutImage={data?.aboutImage}
			/>
			<ContactUs
				whatsappNumber={data?.whatsAppNumber}
				whatsappNumber2={data?.whatsAppNumber2 ?? undefined}
				address={data?.address}
				email={data?.email}
			/>
			<ContinueWatching />
		</>
	);
}
