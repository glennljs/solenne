import { AppWordmark } from "./AppWordmark";

export function Footer() {
	return (
		<footer className="border-t border-card-border bg-light px-[5vw] pt-8 sm:pt-12 pb-28 sm:pb-12 text-center">
			<div className="mb-2">
				<AppWordmark />
			</div>
			<p className="mb-4 text-sm text-muted">Built by parents, for parents.</p>
			<div className="flex justify-center gap-6 text-[13px] text-muted">
				<a
					href="/privacy"
					className="transition-colors hover:text-text-on-light"
				>
					Privacy Policy
				</a>
			</div>
		</footer>
	);
}
