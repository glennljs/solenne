export const SITE_URL = "https://solenne.life";
export const SITE_NAME = "Solenne";
export const DEFAULT_OG_IMAGE_PATH = "/og-image.png";

export type MarketingRoutePath = "/" | "/privacy" | "/terms";

export type SeoMetadata = {
	canonicalPath: MarketingRoutePath;
	description: string;
	imagePath: string;
	noindex?: boolean;
	title: string;
	type: "website";
};

export const seoByPath: Record<MarketingRoutePath, SeoMetadata> = {
	"/": {
		canonicalPath: "/",
		description:
			"Solenne reads school newsletters, coach emails, and family messages, then extracts dates, deadlines, payments, forms, and to-dos into one shared family calendar.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "Solenne | Turn School Emails Into a Shared Family Calendar",
		type: "website",
	},
	"/privacy": {
		canonicalPath: "/privacy",
		description:
			"Read how Solenne collects, uses, protects, and shares personal information for the public website, waitlist, and early-access family planning product.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "Privacy Policy | Solenne",
		type: "website",
	},
	"/terms": {
		canonicalPath: "/terms",
		description:
			"Review the terms that govern access to the Solenne website, waitlist, and early-access family planning product.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "Terms & Conditions | Solenne",
		type: "website",
	},
};

export function absoluteUrl(path: string) {
	return new URL(path, SITE_URL).toString();
}

export function getSeoMetadata(pathname: string) {
	const normalizedPath = normalizeMarketingPath(pathname);
	return seoByPath[normalizedPath] ?? seoByPath["/"];
}

export function normalizeMarketingPath(pathname: string): MarketingRoutePath {
	const normalizedPath = pathname.trim().replace(/\/+$/, "") || "/";

	if (normalizedPath === "/privacy" || normalizedPath === "/terms") {
		return normalizedPath;
	}

	return "/";
}
