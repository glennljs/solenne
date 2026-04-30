import { marketingFaqs } from "./content/marketingFaqs";

export const SITE_URL = "https://solenne.life";
export const SITE_NAME = "Solenne";
export const DEFAULT_OG_IMAGE_PATH = "/og-image.png";

export type MarketingRoutePath =
	| "/"
	| "/privacy"
	| "/terms"
	| "/forgot-permission-slip"
	| "/coparenting-school-emails";

export const marketingRoutePaths: MarketingRoutePath[] = [
	"/",
	"/privacy",
	"/terms",
	"/forgot-permission-slip",
	"/coparenting-school-emails",
];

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
			"Solenne turns school emails, coach updates, and family messages into dates, deadlines, tasks, and reminders in one shared calendar.",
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
	"/forgot-permission-slip": {
		canonicalPath: "/forgot-permission-slip",
		description:
			"Stop missing permission slips, picture day, and field-trip deadlines. Solenne reads school emails and turns them into reminders before things slip past you.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "Forgot the Permission Slip Again? | Solenne",
		type: "website",
	},
	"/coparenting-school-emails": {
		canonicalPath: "/coparenting-school-emails",
		description:
			"Stop the \"I thought you handled it\" texts. Solenne turns school emails into a shared task list so coparents stop missing handoffs.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "Coparenting School Emails Without Missed Handoffs | Solenne",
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

export function getStructuredData(pathname: string) {
	const normalizedPath = normalizeMarketingPath(pathname);
	const canonicalUrl = absoluteUrl(normalizedPath);
	const organization = {
		"@context": "https://schema.org",
		"@type": "Organization",
		name: SITE_NAME,
		url: SITE_URL,
		logo: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
	};
	const webPage = {
		"@context": "https://schema.org",
		"@type": "WebPage",
		name: getSeoMetadata(normalizedPath).title,
		description: getSeoMetadata(normalizedPath).description,
		url: canonicalUrl,
		isPartOf: {
			"@type": "WebSite",
			name: SITE_NAME,
			url: SITE_URL,
		},
	};

	if (normalizedPath !== "/") {
		return [organization, webPage];
	}

	return [
		organization,
		{
			"@context": "https://schema.org",
			"@type": "WebSite",
			name: SITE_NAME,
			url: SITE_URL,
		},
		{
			"@context": "https://schema.org",
			"@type": "SoftwareApplication",
			name: SITE_NAME,
			applicationCategory: "LifestyleApplication",
			operatingSystem: "Web",
			url: canonicalUrl,
			description: seoByPath["/"].description,
			image: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
			offers: {
				"@type": "Offer",
				price: "0",
				priceCurrency: "USD",
				description: "Free for early households.",
			},
		},
		{
			"@context": "https://schema.org",
			"@type": "FAQPage",
			mainEntity: marketingFaqs.map((faq) => ({
				"@type": "Question",
				name: faq.question,
				acceptedAnswer: {
					"@type": "Answer",
					text: faq.answer,
				},
			})),
		},
	];
}

export function normalizeMarketingPath(pathname: string): MarketingRoutePath {
	const normalizedPath = pathname.trim().replace(/\/+$/, "") || "/";

	if (
		normalizedPath === "/privacy" ||
		normalizedPath === "/terms" ||
		normalizedPath === "/forgot-permission-slip" ||
		normalizedPath === "/coparenting-school-emails"
	) {
		return normalizedPath;
	}

	return "/";
}
