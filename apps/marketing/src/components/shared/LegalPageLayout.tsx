import { useEffect, type ReactNode } from "react";
import {
	captureMarketingNavigationClick,
	captureMarketingPageView,
} from "@/posthog";
import { Logo } from "./Logo";

type LegalPage = "privacy" | "terms";

type LegalPageLayoutProps = {
	children: ReactNode;
	effectiveDate: string;
	eyebrow: string;
	page: LegalPage;
	subtitle: string;
	title: string;
};

type LegalSectionProps = {
	children: ReactNode;
	title: string;
};

export function LegalSection({ children, title }: LegalSectionProps) {
	return (
		<section className="rounded-2xl border border-oat bg-surface p-6 shadow-sm md:p-8">
			<h2 className="text-2xl font-medium text-espresso">{title}</h2>
			<div className="mt-3 space-y-3 text-base leading-relaxed text-espresso-75">
				{children}
			</div>
		</section>
	);
}

export function LegalPageLayout({
	children,
	effectiveDate,
	eyebrow,
	page,
	subtitle,
	title,
}: LegalPageLayoutProps) {
	useEffect(() => {
		captureMarketingPageView(page);
	}, [page]);

	return (
		<div className="min-h-screen bg-cream text-espresso">
			<header className="border-b border-oat bg-cream/90 backdrop-blur-md">
				<div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-5 md:px-8 lg:flex-row lg:items-center lg:justify-between">
					<Logo size="sm" />
					<nav className="flex flex-wrap items-center gap-4 text-sm text-espresso-50">
						<a
							href="/"
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "home",
									hrefKind: "route",
								})
							}
							className="text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							Home
						</a>
						<a
							href="/privacy"
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "privacy",
									hrefKind: "route",
								})
							}
							className={`no-underline transition-colors hover:text-espresso ${
								page === "privacy" ? "text-espresso" : "text-espresso-50"
							}`}
						>
							Privacy
						</a>
						<a
							href="/terms"
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "terms",
									hrefKind: "route",
								})
							}
							className={`no-underline transition-colors hover:text-espresso ${
								page === "terms" ? "text-espresso" : "text-espresso-50"
							}`}
						>
							Terms
						</a>
						<a
							href="mailto:support@solenne.life"
							onClick={() =>
								captureMarketingNavigationClick({
									page,
									location: "header",
									target: "contact",
									hrefKind: "mailto",
								})
							}
							className="text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							Contact
						</a>
					</nav>
				</div>
			</header>

			<main className="px-6 py-16 md:px-8 md:py-20">
				<div className="mx-auto max-w-5xl">
					<div className="max-w-3xl">
						<p className="mb-3 text-sm font-medium uppercase tracking-wider text-sage">
							{eyebrow}
						</p>
						<h1 className="font-display text-4xl font-medium tracking-tight text-espresso">
							{title}
						</h1>
						<p className="mt-4 max-w-2xl text-base leading-relaxed text-espresso-75">
							{subtitle}
						</p>
						<p className="mt-3 text-sm text-espresso-50">
							Effective date: {effectiveDate}
						</p>
					</div>

					<div className="mt-12 space-y-8">{children}</div>
				</div>
			</main>
		</div>
	);
}
