import {
	MARKETING_PRICING_NOTE_PATH,
	MARKETING_PRIVACY_PATH,
	MARKETING_SITE_URL,
	MARKETING_TERMS_PATH,
} from "@solenne/constants";

const marketingBaseUrl = () => {
	const configured = import.meta.env.VITE_MARKETING_URL?.trim();
	const base =
		configured && configured.length > 0 ? configured : MARKETING_SITE_URL;
	const url = base.startsWith("http") ? base : `https://${base}`;
	return url.replace(/\/$/, "");
};

export const marketingTermsUrl = () =>
	`${marketingBaseUrl()}${MARKETING_TERMS_PATH}`;

export const marketingPrivacyUrl = () =>
	`${marketingBaseUrl()}${MARKETING_PRIVACY_PATH}`;

export const marketingPricingNoteUrl = () =>
	`${marketingBaseUrl()}${MARKETING_PRICING_NOTE_PATH}`;
