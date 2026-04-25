import { FAQ } from "@/components/marketing/FAQ";
import { Features } from "@/components/marketing/Features";
import { FinalCTA } from "@/components/marketing/FinalCTA";
import { Hero } from "@/components/marketing/Hero";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { PainPoints } from "@/components/marketing/PainPoints";
import { Pricing } from "@/components/marketing/Pricing";
import { MarketingLayout } from "@/components/shared/MarketingLayout";

export function HomePage() {
	return (
		<MarketingLayout>
			<Hero />
			<PainPoints />
			<HowItWorks />
			<Features />
			<Pricing />
			<FAQ />
			<FinalCTA />
		</MarketingLayout>
	);
}
