import { ArrowRight } from "lucide-react";

import type { BlogCta } from "@/content/blog";

interface BlogCTAProps {
	cta: BlogCta;
}

export function BlogCTA({ cta }: BlogCTAProps) {
	return (
		<section className="rounded-2xl bg-sage px-7 py-8 md:px-8 md:py-9">
			<p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/70">
				Try Solenne
			</p>
			<p className="mt-2 font-display text-2xl font-medium leading-tight tracking-tight text-white md:text-[1.625rem]">
				{cta.title}
			</p>
			<p className="mt-2.5 text-[0.9375rem] leading-relaxed text-white/80">
				{cta.body}
			</p>
			<a
				className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-sage-dark no-underline transition-colors hover:bg-cream"
				href={cta.href}
			>
				{cta.label}
				<ArrowRight aria-hidden="true" size={15} strokeWidth={2} />
			</a>
		</section>
	);
}
