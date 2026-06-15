import { Reviews } from "@/components/marketing/Reviews";
import { V2Email } from "@/components/v2/V2Email";
import { V2Family } from "@/components/v2/V2Family";
import { V2FinalCta } from "@/components/v2/V2FinalCta";
import { V2Footer } from "@/components/v2/V2Footer";
import { V2Hero } from "@/components/v2/V2Hero";
import { V2Nav } from "@/components/v2/V2Nav";
import { V2Talk } from "@/components/v2/V2Talk";
import { V2Ticker } from "@/components/v2/V2Ticker";
import { V2Trust } from "@/components/v2/V2Trust";

/**
 * Alternate "Sol agent" landing page for ad A/B testing (noindex, excluded
 * from the sitemap). Self-contained funnel: its own minimal nav and footer,
 * no routes out except sign-in/up and the legal pages. Shares the home
 * page's design language and brand tokens.
 */
export function V2Page() {
	return (
		<div className="min-h-screen bg-cream">
			<span id="top" aria-hidden="true" />
			<V2Nav />
			<main>
				<V2Hero />
				<V2Ticker />
				<V2Talk />
				<V2Trust />
				<V2Email />
				<V2Family />
				<Reviews />
				<V2FinalCta />
			</main>
			<V2Footer />
		</div>
	);
}
