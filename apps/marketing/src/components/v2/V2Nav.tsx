import { useEffect, useState } from "react";
import { appSignInUrl, appSignUpUrl } from "@/lib/appUrl";
import { captureMarketingCtaClick } from "@/posthog";
import { BrandMark } from "./icons";

/**
 * Minimal funnel nav: this page exists for ad traffic, so the only links are
 * in-page anchors and the sign-in/sign-up pair — no routes out of the funnel.
 */
export function V2Nav() {
	const [stuck, setStuck] = useState(false);

	useEffect(() => {
		const onScroll = () => setStuck(window.scrollY > 8);
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);

	const linkClass =
		"text-[0.93rem] font-medium text-espresso-75 no-underline transition-colors hover:text-espresso";

	return (
		<header
			className={`sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
				stuck
					? "border-oat bg-cream/85 shadow-sm backdrop-blur-[14px]"
					: "border-transparent bg-transparent"
			}`}
		>
			<div className="mx-auto flex h-[4.5rem] w-full max-w-[1180px] items-center justify-between px-6 md:px-8">
				<a
					href="#top"
					aria-label="Solenne home"
					className="inline-flex items-center gap-2 no-underline"
				>
					<BrandMark className="h-[1.85rem] w-[1.85rem] shrink-0" />
					<span className="font-display text-[1.3rem] font-semibold tracking-tight text-espresso">
						Solenne
					</span>
				</a>
				<nav className="hidden items-center gap-8 md:flex">
					<a href="#talk" className={linkClass}>
						Ask &amp; tell
					</a>
					<a href="#email" className={linkClass}>
						Forward it in
					</a>
					<a href="#reviews" className={linkClass}>
						Reviews
					</a>
				</nav>
				<div className="flex items-center gap-[0.6rem]">
					<a
						href={appSignInUrl()}
						className="hidden text-sm text-espresso-50 no-underline transition-colors hover:text-espresso sm:inline"
					>
						Sign in
					</a>
					<a
						href={appSignUpUrl()}
						onClick={() =>
							captureMarketingCtaClick({
								page: "v2",
								location: "nav",
								target: "sign_up",
							})
						}
						className="inline-flex items-center rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white no-underline transition-colors hover:bg-sage-dark"
					>
						Get started
					</a>
				</div>
			</div>
		</header>
	);
}
