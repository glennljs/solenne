import { BrandMark } from "./icons";

export function V2Footer() {
	return (
		<footer className="mt-24 border-t border-oat py-12 md:mt-32">
			<div className="mx-auto flex w-full max-w-[1180px] flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center md:px-8">
				<div className="flex items-center gap-2">
					<BrandMark className="h-6 w-6 shrink-0" />
					<span className="font-display text-lg font-medium tracking-tight text-espresso">
						Solenne
					</span>
					<span className="ml-1 text-sm text-espresso-50">
						— family life, finally handed off.
					</span>
				</div>
				<nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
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
					<span className="text-xs text-espresso-50">
						&copy; 2026 Solenne
					</span>
				</nav>
			</div>
		</footer>
	);
}
