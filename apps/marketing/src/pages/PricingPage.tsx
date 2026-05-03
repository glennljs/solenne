import { FinalCTA } from "@/components/marketing/FinalCTA";
import { Pricing } from "@/components/marketing/Pricing";
import { MarketingLayout } from "@/components/shared/MarketingLayout";

const PAGE = "pricing" as const;

export function PricingPage() {
	return (
		<MarketingLayout page={PAGE}>
			<Pricing page={PAGE} />
			<FinalCTA page={PAGE} />
		</MarketingLayout>
	);
}
