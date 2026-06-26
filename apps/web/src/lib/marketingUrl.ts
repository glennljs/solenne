const FALLBACK_MARKETING_URL = "https://solenne.life";

const marketingBaseUrl = () => {
	const configured = import.meta.env.VITE_MARKETING_URL?.trim();
	const base =
		configured && configured.length > 0 ? configured : FALLBACK_MARKETING_URL;
	const url = base.startsWith("http") ? base : `https://${base}`;
	return url.replace(/\/$/, "");
};

export const marketingTermsUrl = () => `${marketingBaseUrl()}/terms`;

export const marketingPrivacyUrl = () => `${marketingBaseUrl()}/privacy`;

export const marketingPricingNoteUrl = () =>
	`${marketingBaseUrl()}/pricing#note-on-pricing`;
