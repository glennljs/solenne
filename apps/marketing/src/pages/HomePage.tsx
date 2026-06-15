import { FounderNote } from "@/components/home/FounderNote";
import { HomeCalendar } from "@/components/home/HomeCalendar";
import { HomeFaq } from "@/components/home/HomeFaq";
import { HomeFinalCta } from "@/components/home/HomeFinalCta";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeSteps } from "@/components/home/HomeSteps";
import { MeetSol } from "@/components/home/MeetSol";
import { NewsletterMath } from "@/components/home/NewsletterMath";
import { Reviews } from "@/components/marketing/Reviews";
import { MarketingLayout } from "@/components/shared/MarketingLayout";

export function HomePage() {
	return (
		<MarketingLayout>
			<HomeHero />
			<NewsletterMath />
			<HomeSteps />
			<MeetSol />
			<HomeCalendar />
			<Reviews />
			<FounderNote />
			<HomeFaq />
			<HomeFinalCta />
		</MarketingLayout>
	);
}
