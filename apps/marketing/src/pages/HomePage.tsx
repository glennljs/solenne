import { AlertTriangle, Search } from "lucide-react";
import { FAQ } from "@/components/marketing/FAQ";
import { FinalCTA } from "@/components/marketing/FinalCTA";
import { Hero } from "@/components/marketing/Hero";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { PainPoints, type PainPoint } from "@/components/marketing/PainPoints";
import { Reviews } from "@/components/marketing/Reviews";
import { MarketingLayout } from "@/components/shared/MarketingLayout";

const homePains: PainPoint[] = [
	{
		icon: AlertTriangle,
		title: "Buried in email",
		description:
			"Important dates hide in paragraph 3 of a 10-paragraph newsletter, or inside the flyer, PDF, or screenshot attached to it. You only find them when it's too late.",
	},
	{
		icon: Search,
		title: "Things fall through cracks",
		description:
			"Permission slips, $5 fees, picture day outfits. Not because you don't care — because no system catches them.",
	},
];

export function HomePage() {
	return (
		<MarketingLayout>
			<Hero />
			<PainPoints pains={homePains} />
			<HowItWorks />
			<Reviews />
			<FAQ background="cream" />
			<FinalCTA background="tint" />
		</MarketingLayout>
	);
}
