import { FinalCTA } from "@/components/marketing/FinalCTA";
import { Pricing } from "@/components/marketing/Pricing";
import { PricingNote } from "@/components/marketing/PricingNote";
import { MarketingLayout } from "@/components/shared/MarketingLayout";

const PAGE = "pricing" as const;

export function PricingPage() {
	return (
		<MarketingLayout page={PAGE}>
			<Pricing page={PAGE} />
			<PricingNote />
			<FinalCTA page={PAGE} />
		</MarketingLayout>
	);
}
