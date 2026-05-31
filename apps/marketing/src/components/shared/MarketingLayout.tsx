import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { appSignInUrl, appSignUpUrl } from "@/lib/appUrl";
import type { MarketingPage } from "@/posthog";
import { Logo } from "./Logo";

interface MarketingLayoutProps {
	children: ReactNode;
	page?: MarketingPage;
}

export function MarketingLayout({
	children,
	page = "home",
}: MarketingLayoutProps) {
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

	useEffect(() => {
		if (!mobileMenuOpen) return;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") setMobileMenuOpen(false);
		};
		window.addEventListener("keydown", onKey);
		return () => {
			document.body.style.overflow = previousOverflow;
			window.removeEventListener("keydown", onKey);
		};
	}, [mobileMenuOpen]);

	const onHomePage = page === "home";

	const sectionAnchor = (anchor: string) =>
		onHomePage ? `#${anchor}` : `/#${anchor}`;

	const closeMobileMenu = () => setMobileMenuOpen(false);

	return (
		<div className="min-h-screen bg-cream">
			<nav className="fixed top-0 left-0 right-0 z-50 border-b border-oat bg-cream/80 backdrop-blur-md">
				<div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-6 md:px-8">
					<div className="justify-self-start">
						<Logo size="md" className="translate-y-[3px]" />
					</div>
					<div className="hidden items-center gap-8 md:flex">
						<a
							href={sectionAnchor("how-it-works")}
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							How It Works
						</a>
						<a
							href="/pricing"
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							Pricing
						</a>
						<a
							href="/blog"
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							Blog
						</a>
						<a
							href={sectionAnchor("faq")}
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							FAQ
						</a>
					</div>
					<div className="col-start-3 flex items-center gap-3 justify-self-end">
						<a
							href={appSignInUrl()}
							className="hidden text-sm text-espresso-50 no-underline transition-colors hover:text-espresso sm:inline md:inline"
						>
							Sign in
						</a>
						<a
							href={appSignUpUrl()}
							className="hidden items-center rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white no-underline transition-colors hover:bg-sage-dark md:inline-flex"
						>
							Get started free
						</a>
						<a
							href={appSignUpUrl()}
							className="inline-flex items-center rounded-lg bg-sage px-3 py-1.5 text-sm font-medium text-white no-underline transition-colors hover:bg-sage-dark md:hidden"
						>
							Start free
						</a>
						<button
							type="button"
							aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
							aria-expanded={mobileMenuOpen}
							aria-controls="mobile-nav-panel"
							onClick={() => setMobileMenuOpen((open) => !open)}
							className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-lg text-espresso transition-colors hover:bg-oat/60 md:hidden"
						>
							{mobileMenuOpen ? (
								<X className="h-5 w-5" strokeWidth={2} />
							) : (
								<Menu className="h-5 w-5" strokeWidth={2} />
							)}
						</button>
					</div>
				</div>
			</nav>

			{mobileMenuOpen ? (
				<div
					className="fixed inset-0 top-16 z-40 md:hidden"
					onClick={closeMobileMenu}
				>
					<div
						className="absolute inset-0 bg-espresso/20 backdrop-blur-sm"
						aria-hidden="true"
					/>
					<div
						id="mobile-nav-panel"
						className="absolute inset-x-0 top-0 border-b border-oat bg-cream shadow-lg"
						onClick={(event) => event.stopPropagation()}
					>
						<nav className="flex flex-col px-6 py-4">
							<a
								href={sectionAnchor("how-it-works")}
								onClick={closeMobileMenu}
								className="border-b border-oat/60 py-4 text-base text-espresso no-underline"
							>
								How It Works
							</a>
							<a
								href="/pricing"
								onClick={closeMobileMenu}
								className="border-b border-oat/60 py-4 text-base text-espresso no-underline"
							>
								Pricing
							</a>
							<a
								href="/blog"
								onClick={closeMobileMenu}
								className="border-b border-oat/60 py-4 text-base text-espresso no-underline"
							>
								Blog
							</a>
							<a
								href={sectionAnchor("faq")}
								onClick={closeMobileMenu}
								className="border-b border-oat/60 py-4 text-base text-espresso no-underline"
							>
								FAQ
							</a>
							<div className="mt-4 flex flex-col gap-3">
								<a
									href={appSignInUrl()}
									onClick={closeMobileMenu}
									className="rounded-lg border border-oat py-3 text-center text-sm font-medium text-espresso no-underline"
								>
									Sign in
								</a>
								<a
									href={appSignUpUrl()}
									onClick={closeMobileMenu}
									className="rounded-lg bg-sage py-3 text-center text-sm font-medium text-white no-underline"
								>
									Get started free
								</a>
							</div>
						</nav>
					</div>
				</div>
			) : null}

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
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									How It Works
								</a>
								<a
									href="/pricing"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Pricing
								</a>
								<a
									href="/blog"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Blog
								</a>
								<a
									href={sectionAnchor("faq")}
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									FAQ
								</a>
							</div>
							<div className="flex flex-col gap-2">
								<span className="font-medium text-espresso">For families</span>
								<a
									href="/forgot-permission-slip"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Never miss a deadline
								</a>
								<a
									href="/coparenting-school-emails"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Share with a coparent
								</a>
								<a
									href="/buried-in-paragraph-6"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Surface buried dates
								</a>
							</div>
							<div className="flex flex-col gap-2">
								<span className="font-medium text-espresso">Company</span>
								<a
									href="/about"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									About
								</a>
								<a
									href="/privacy"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Privacy
								</a>
								<a
									href="/terms"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Terms
								</a>
								<a
									href="/support"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Support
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
