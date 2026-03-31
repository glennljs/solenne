import { useEffect, useState } from "react";
import { AppWordmark } from "./AppWordmark";

export function Header() {
	const [scrolled, setScrolled] = useState(false);

	useEffect(() => {
		const onScroll = () => setScrolled(window.scrollY > 40);
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);

	return (
		<header
			className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-[5vw] py-3 sm:py-4 transition-all duration-300 ${
				scrolled
					? "bg-light/85 shadow-[0_1px_0_rgba(0,0,0,0.06)] backdrop-blur-xl"
					: ""
			}`}
		>
			<AppWordmark />
			<a
				href="#waitlist"
				className="rounded-lg bg-accent px-5 py-2.5 sm:px-7 sm:py-3 font-display text-xs sm:text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-accent-hover"
			>
				Join Waitlist
			</a>
		</header>
	);
}
