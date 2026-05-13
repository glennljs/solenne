import { marketingPrivacyUrl, marketingTermsUrl } from "../lib/marketingUrl";

export const PasswordAuthLegalFooter = () => (
	<p className="text-center text-xs text-espresso-50 mt-6 leading-relaxed m-0">
		By continuing, you agree to Solenne's{" "}
		<a
			href={marketingTermsUrl()}
			className="text-espresso-75 hover:text-espresso no-underline border-b border-oat hover:border-stone transition-colors"
		>
			Terms
		</a>{" "}
		and{" "}
		<a
			href={marketingPrivacyUrl()}
			className="text-espresso-75 hover:text-espresso no-underline border-b border-oat hover:border-stone transition-colors"
		>
			Privacy Policy
		</a>
		.
	</p>
);
