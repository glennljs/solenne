import { useEffect, type ReactNode } from "react";
import { appSignInUrl, appSignUpUrl } from "@/lib/appUrl";
import {
	captureMarketingNavigationClick,
	captureMarketingPageView,
	type MarketingPage,
} from "@/posthog";
import { Logo } from "./Logo";

interface MarketingLayoutProps {
	children: ReactNode;
	page?: MarketingPage;
}

export function MarketingLayout({
	children,
	page = "home",
}: MarketingLayoutProps) {
	useEffect(() => {
		captureMarketingPageView(page);
	}, [page]);

	const onHomePage = page === "home";

	const sectionAnchor = (anchor: string) =>
		onHomePage ? `#${anchor}` : `/#${anchor}`;

	return (
		<div className="min-h-screen bg-cream">
			<nav className="fixed top-0 left-0 right-0 z-50 border-b border-oat bg-cream/80 backdrop-blur-md">
				<div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-6 md:px-8">
					<div className="justify-self-start">
						<Logo size="md" />
					</div>
					<div className="hidden items-center gap-8 md:flex">
						<a
							href={sectionAnchor("how-it-works")}
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "how_it_works",
									hrefKind: onHomePage ? "anchor" : "route",
								})
							}
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							How It Works
						</a>
						<a
							href={sectionAnchor("features")}
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "features",
									hrefKind: onHomePage ? "anchor" : "route",
								})
							}
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							Features
						</a>
						<a
							href={sectionAnchor("pricing")}
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "pricing",
									hrefKind: onHomePage ? "anchor" : "route",
								})
							}
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							Pricing
						</a>
						<a
							href="/blog"
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "blog",
									hrefKind: "route",
								})
							}
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							Blog
						</a>
						<a
							href={sectionAnchor("faq")}
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "faq",
									hrefKind: onHomePage ? "anchor" : "route",
								})
							}
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							FAQ
						</a>
					</div>
					<div className="flex items-center gap-3 justify-self-end">
						<a
							href={appSignInUrl()}
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "sign_in",
									hrefKind: "external",
								})
							}
							className="hidden text-sm text-espresso-50 no-underline transition-colors hover:text-espresso sm:inline"
						>
							Sign in
						</a>
						<a
							href={appSignUpUrl()}
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "sign_up",
									hrefKind: "external",
								})
							}
							className="hidden items-center rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white no-underline transition-colors hover:bg-sage-dark sm:inline-flex"
						>
							Get started free
						</a>
					</div>
				</div>
			</nav>

			<main className="pt-16">{children}</main>

			<footer className="mt-32 border-t border-oat py-16">
				<div className="mx-auto max-w-6xl px-6 md:px-8">
					<div className="flex flex-col items-start justify-between gap-8 md:flex-row">
						<div>
							<Logo size="sm" />
							<p className="mt-2 max-w-xs text-sm text-espresso-50">
								Family life, finally organized. One shared place for everything
								that matters.
							</p>
						</div>
						<div className="flex flex-wrap gap-12 text-sm">
							<div className="flex flex-col gap-2">
								<span className="font-medium text-espresso">Product</span>
								<a
									href={sectionAnchor("how-it-works")}
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_product",
											target: "how_it_works",
											hrefKind: onHomePage ? "anchor" : "route",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									How It Works
								</a>
								<a
									href={sectionAnchor("features")}
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_product",
											target: "features",
											hrefKind: onHomePage ? "anchor" : "route",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Features
								</a>
								<a
									href={sectionAnchor("pricing")}
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_product",
											target: "pricing",
											hrefKind: onHomePage ? "anchor" : "route",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Pricing
								</a>
								<a
									href="/blog"
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_product",
											target: "blog",
											hrefKind: "route",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Blog
								</a>
								<a
									href={sectionAnchor("faq")}
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_product",
											target: "faq",
											hrefKind: onHomePage ? "anchor" : "route",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									FAQ
								</a>
							</div>
							<div className="flex flex-col gap-2">
								<span className="font-medium text-espresso">For families</span>
								<a
									href="/forgot-permission-slip"
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_for_families",
											target: "forgot_permission_slip",
											hrefKind: "route",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Never miss a deadline
								</a>
								<a
									href="/coparenting-school-emails"
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_for_families",
											target: "coparenting_school_emails",
											hrefKind: "route",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Share with a coparent
								</a>
							</div>
							<div className="flex flex-col gap-2">
								<span className="font-medium text-espresso">Company</span>
								<a
									href="/privacy"
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_company",
											target: "privacy",
											hrefKind: "route",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Privacy
								</a>
								<a
									href="/terms"
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_company",
											target: "terms",
											hrefKind: "route",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Terms
								</a>
								<a
									href="mailto:support@solenne.life"
									onClick={() =>
										captureMarketingNavigationClick({
											page,
											location: "footer_company",
											target: "contact",
											hrefKind: "mailto",
										})
									}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Contact
								</a>
							</div>
						</div>
					</div>
					<div className="mt-12 border-t border-oat pt-8 text-xs text-espresso-50">
						&copy; 2026 Solenne. All rights reserved.
					</div>
				</div>
			</footer>
		</div>
	);
}
