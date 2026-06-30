import {
	MARKETING_PRICING_NOTE_PATH,
	MARKETING_SITE_URL,
} from "@solenne/constants";

const marketingBaseUrl = () => {
	const configured = process.env.EXPO_PUBLIC_MARKETING_URL?.trim();
	const base =
		configured && configured.length > 0 ? configured : MARKETING_SITE_URL;
	const url = base.startsWith("http") ? base : `https://${base}`;
	return url.replace(/\/$/, "");
};

export const marketingPricingNoteUrl = () =>
	`${marketingBaseUrl()}${MARKETING_PRICING_NOTE_PATH}`;
