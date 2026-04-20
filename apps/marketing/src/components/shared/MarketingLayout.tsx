import type { ReactNode } from "react";
import { Logo } from "./Logo";

interface MarketingLayoutProps {
	children: ReactNode;
}

export function MarketingLayout({ children }: MarketingLayoutProps) {
	return (
		<div className="min-h-screen bg-cream">
			<nav className="fixed top-0 left-0 right-0 z-50 border-b border-oat bg-cream/80 backdrop-blur-md">
				<div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 md:px-8">
					<Logo size="md" />
					<div className="hidden items-center gap-8 md:flex">
						<a
							href="#how-it-works"
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							How It Works
						</a>
						<a
							href="#features"
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							Features
						</a>
						<a
							href="#faq"
							className="text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						>
							FAQ
						</a>
					</div>
					<div className="flex items-center gap-3">
						<a
							href="/dashboard"
							className="hidden text-sm text-espresso-50 no-underline transition-colors hover:text-espresso sm:inline"
						>
							Sign in
						</a>
						<a
							href="#waitlist"
							className="inline-flex items-center rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white no-underline transition-colors hover:bg-sage-dark"
						>
							Join waitlist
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
						<div className="flex gap-12 text-sm">
							<div className="flex flex-col gap-2">
								<span className="font-medium text-espresso">Product</span>
								<a
									href="#how-it-works"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									How It Works
								</a>
								<a
									href="#features"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Features
								</a>
								<a
									href="#faq"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									FAQ
								</a>
							</div>
							<div className="flex flex-col gap-2">
								<span className="font-medium text-espresso">Company</span>
								<a
									href="#"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Privacy
								</a>
								<a
									href="#"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Terms
								</a>
								<a
									href="#"
									className="text-espresso-50 no-underline transition-colors hover:text-espresso"
								>
									Contact
								</a>
							</div>
						</div>
					</div>
					<div className="mt-12 border-t border-oat pt-8 text-xs text-espresso-50">
						&copy; 2025 Solenne. All rights reserved.
					</div>
				</div>
			</footer>
		</div>
	);
}
