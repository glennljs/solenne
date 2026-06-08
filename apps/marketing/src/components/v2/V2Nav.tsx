import { useEffect, useState } from "react";
import { appSignInUrl, appSignUpUrl } from "@/lib/appUrl";
import { captureMarketingCtaClick } from "@/posthog";
import { BrandMark } from "./icons";

export function V2Nav() {
	const [stuck, setStuck] = useState(false);

	useEffect(() => {
		const onScroll = () => setStuck(window.scrollY > 8);
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);

	return (
		<header className={`nav${stuck ? " is-stuck" : ""}`}>
			<div className="wrap nav__in">
				<a className="brand" href="#top" aria-label="Solenne home">
					<BrandMark className="brand__mark" />
					<span className="brand__name">Solenne</span>
				</a>
				<nav className="nav__links">
					<a href="#talk">Ask &amp; Tell</a>
					<a href="#trust">How it works</a>
					<a href="#email">Forward it in</a>
					<a href="#family">For the family</a>
				</nav>
				<div className="nav__actions">
					<a className="btn btn--ghost" href={appSignInUrl()}>
						Sign in
					</a>
					<a
						className="btn btn--primary"
						href={appSignUpUrl()}
						onClick={() =>
							captureMarketingCtaClick({
								page: "v2",
								location: "nav",
								target: "sign_up",
							})
						}
					>
						Get started
					</a>
				</div>
			</div>
		</header>
	);
}
