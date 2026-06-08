import { useEffect, useRef } from "react";
import "@/components/v2/v2.css";
import { V2Email } from "@/components/v2/V2Email";
import { V2Family } from "@/components/v2/V2Family";
import { V2FinalCta } from "@/components/v2/V2FinalCta";
import { V2Footer } from "@/components/v2/V2Footer";
import { V2Hero } from "@/components/v2/V2Hero";
import { V2Nav } from "@/components/v2/V2Nav";
import { V2Talk } from "@/components/v2/V2Talk";
import { V2Ticker } from "@/components/v2/V2Ticker";
import { V2Trust } from "@/components/v2/V2Trust";

const DM_MONO_HREF =
	"https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap";
const DM_MONO_LINK_ID = "v2-dm-mono-font";

// DM Mono powers the monospace command chips on this page only. It is loaded
// here (rather than in the shared index.html) so the rest of the marketing
// site never pays for a font it does not use.
function useDmMonoFont() {
	useEffect(() => {
		if (document.getElementById(DM_MONO_LINK_ID)) return;
		const link = document.createElement("link");
		link.id = DM_MONO_LINK_ID;
		link.rel = "stylesheet";
		link.href = DM_MONO_HREF;
		document.head.appendChild(link);
	}, []);
}

// Scroll-reveal: fade/slide `.reveal` elements in as they enter the viewport,
// mirroring the prototype. Reduced motion (and missing IntersectionObserver)
// reveals everything immediately.
function useRevealOnScroll(rootRef: React.RefObject<HTMLDivElement | null>) {
	useEffect(() => {
		const root = rootRef.current;
		if (!root) return;

		const reveals = Array.from(root.querySelectorAll<HTMLElement>(".reveal"));
		const reduce = window.matchMedia?.(
			"(prefers-reduced-motion: reduce)",
		).matches;

		if (reduce || !("IntersectionObserver" in window)) {
			for (const el of reveals) el.classList.add("in");
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						entry.target.classList.add("in");
						observer.unobserve(entry.target);
					}
				}
			},
			{ threshold: 0.14, rootMargin: "0px 0px -8% 0px" },
		);

		for (const el of reveals) observer.observe(el);
		return () => observer.disconnect();
	}, [rootRef]);
}

export function V2Page() {
	const rootRef = useRef<HTMLDivElement>(null);
	useDmMonoFont();
	useRevealOnScroll(rootRef);

	return (
		<div className="v2" ref={rootRef}>
			<div className="v2-wash" aria-hidden="true" />
			<div className="v2-grain" aria-hidden="true" />

			<V2Nav />
			<a id="top" aria-hidden="true" />

			<V2Hero />
			<V2Ticker />
			<V2Talk />
			<V2Trust />
			<V2Email />
			<V2Family />
			<V2FinalCta />
			<V2Footer />
		</div>
	);
}
