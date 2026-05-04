import { ArrowRight } from "lucide-react";

import type { BlogCta } from "@/content/blog";
import {
	captureMarketingCtaClick,
	type MarketingPage,
} from "@/posthog";

interface BlogCTAProps {
	cta: BlogCta;
	page?: MarketingPage;
}

export function BlogCTA({ cta, page = "blog" }: BlogCTAProps) {
	return (
		<section className="rounded-2xl border border-oat bg-oat-light/50 px-7 py-8 md:px-8 md:py-9">
			<p className="text-[11px] font-medium uppercase tracking-[0.12em] text-sage">
				Try Solenne
			</p>
			<p className="mt-2 font-display text-2xl font-medium leading-tight tracking-tight text-espresso md:text-[1.625rem]">
				{cta.title}
			</p>
			<p className="mt-2.5 text-[0.9375rem] leading-relaxed text-espresso-75">
				{cta.body}
			</p>
			<a
				className="mt-6 inline-flex items-center gap-2 rounded-xl bg-sage px-5 py-2.5 text-sm font-medium text-white no-underline transition-colors hover:bg-sage-dark"
				href={cta.href}
				onClick={() =>
					captureMarketingCtaClick({
						page,
						location: "blog_article_cta",
						target: cta.href,
					})
				}
			>
				{cta.label}
				<ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
			</a>
		</section>
	);
}
