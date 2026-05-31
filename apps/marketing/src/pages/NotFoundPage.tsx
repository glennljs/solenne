import { ArrowRight } from "lucide-react";

import { MarketingLayout } from "@/components/shared/MarketingLayout";

export function NotFoundPage() {
	return (
		<MarketingLayout>
			<section className="px-6 py-24 md:px-8 md:py-32">
				<div className="mx-auto max-w-xl text-center">
					<p className="text-sm font-medium uppercase tracking-wider text-sage">
						404
					</p>
					<h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-espresso md:text-5xl">
						We couldn't find that page
					</h1>
					<p className="mt-5 text-base leading-relaxed text-espresso-50">
						The link may be broken or the page may have moved. Let's get you
						back to turning family emails into a shared plan.
					</p>
					<div className="mt-8 flex flex-wrap items-center justify-center gap-3">
						<a
							href="/"
							className="inline-flex items-center justify-center gap-2 rounded-xl bg-sage px-6 py-3 text-base font-medium text-white no-underline shadow-md transition-colors hover:bg-sage-dark hover:shadow-lg"
						>
							Back to home
							<ArrowRight aria-hidden="true" className="h-4 w-4" />
						</a>
						<a
							href="/blog"
							className="inline-flex items-center justify-center gap-2 rounded-xl border border-oat px-6 py-3 text-base font-medium text-espresso no-underline transition-colors hover:border-stone"
						>
							Read the blog
						</a>
					</div>
				</div>
			</section>
		</MarketingLayout>
	);
}
