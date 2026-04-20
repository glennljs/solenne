import { FAQ } from "@/components/marketing/FAQ";
import { Features } from "@/components/marketing/Features";
import { Hero } from "@/components/marketing/Hero";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { PainPoints } from "@/components/marketing/PainPoints";
import { WaitlistCTA } from "@/components/marketing/WaitlistCTA";
import { MarketingLayout } from "@/components/shared/MarketingLayout";

export function HomePage() {
	return (
		<MarketingLayout>
			<Hero />
			<PainPoints />
			<HowItWorks />
			<Features />
			<FAQ />
			<WaitlistCTA />
		</MarketingLayout>
	);
}
