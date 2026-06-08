import { appSignUpUrl } from "@/lib/appUrl";
import { BrandMark } from "./icons";

export function V2Footer() {
	return (
		<footer>
			<div className="wrap foot">
				<div className="foot__brand">
					<BrandMark style={{ width: "1.5rem", height: "1.5rem" }} />
					<span>Solenne</span>
					<span className="foot__tag">— family life, finally handed off.</span>
				</div>
				<nav className="foot__links">
					<a href="#talk">Ask &amp; Tell</a>
					<a href="#email">Forward it in</a>
					<a href="#family">For the family</a>
					<a href={appSignUpUrl()}>Get started</a>
				</nav>
			</div>
		</footer>
	);
}
