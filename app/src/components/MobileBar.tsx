import { useEffect, useState } from "react";

export function MobileBar() {
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const hero = document.querySelector("section");
		if (!hero) return;

		const observer = new IntersectionObserver(
			([entry]) => {
				setVisible(!entry.isIntersecting);
			},
			{ threshold: 0 },
		);
		observer.observe(hero);
		return () => observer.disconnect();
	}, []);

	return (
		<div
			className={`fixed bottom-0 left-0 right-0 z-50 border-t border-card-border bg-light/95 p-4 backdrop-blur-xl transition-transform duration-300 sm:hidden ${
				visible ? "translate-y-0" : "translate-y-full"
			}`}
		>
			<a
				href="#waitlist"
				className="flex h-13 w-full items-center justify-center rounded-lg bg-accent font-display text-base font-semibold text-white"
			>
				Join Waitlist →
			</a>
		</div>
	);
}
