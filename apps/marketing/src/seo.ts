import {
	blogPosts,
	blogRoutePaths,
	getBlogPostByPath,
	type BlogPost,
} from "./content/blog";
import { marketingFaqs } from "./content/marketingFaqs";
import { supportFaqs } from "./content/support";

export const SITE_URL = "https://solenne.life";
export const SITE_NAME = "Solenne";
export const DEFAULT_OG_IMAGE_PATH = "/og-image.png";

export type StaticMarketingRoutePath =
	| "/"
	| "/pricing"
	| "/privacy"
	| "/support"
	| "/terms"
	| "/forgot-permission-slip"
	| "/coparenting-school-emails"
	| "/buried-in-paragraph-6";

export type MarketingRoutePath =
	| StaticMarketingRoutePath
	| "/blog"
	| `/blog/${string}`;

export const marketingRoutePaths: MarketingRoutePath[] = [
	"/",
	"/pricing",
	"/privacy",
	"/support",
	"/terms",
	"/forgot-permission-slip",
	"/coparenting-school-emails",
	"/buried-in-paragraph-6",
	"/blog",
	...blogRoutePaths,
];

export type SeoMetadata = {
	canonicalPath: MarketingRoutePath | string;
	description: string;
	imagePath: string;
	noindex?: boolean;
	title: string;
	type: "article" | "website";
};

export const seoByPath: Record<StaticMarketingRoutePath, SeoMetadata> = {
	"/": {
		canonicalPath: "/",
		description:
			"Solenne turns school emails, PDFs, image attachments, coach updates, and family messages into dates, deadlines, tasks, and reminders in one shared calendar.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "Solenne | Turn School Emails Into a Shared Family Calendar",
		type: "website",
	},
	"/pricing": {
		canonicalPath: "/pricing",
		description:
			"Solenne is free for early households. See what's included while in early access and how pricing will work when paid plans launch.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "Pricing | Solenne",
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
	"/support": {
		canonicalPath: "/support",
		description:
			"Contact Solenne support for account access, forwarding, email processing, household invites, reminders, privacy, and data requests.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "Support | Solenne",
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
	"/buried-in-paragraph-6": {
		canonicalPath: "/buried-in-paragraph-6",
		description:
			"School newsletters bury important dates between paragraphs of fluff. Solenne reads every line of every email and surfaces only the dates, forms, and fees onto your family calendar.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "The Date Was in Paragraph 6 | Solenne",
		type: "website",
	},
};

const blogIndexSeo: SeoMetadata = {
	canonicalPath: "/blog",
	description:
		"Practical systems for school emails, permission slips, co-parent handoffs, deadlines, and household logistics from Solenne.",
	imagePath: DEFAULT_OG_IMAGE_PATH,
	title: "Solenne Blog | School Email and Family Logistics Systems",
	type: "website",
};

export function absoluteUrl(path: string) {
	return new URL(path, SITE_URL).toString();
}

export function getSeoMetadata(pathname: string) {
	const normalizedPath = normalizeMarketingPath(pathname);
	const blogPost = getBlogPostByPath(normalizedPath);

	if (blogPost) {
		return getBlogPostSeo(blogPost);
	}

	if (normalizedPath === "/blog") {
		return blogIndexSeo;
	}

	if (isStaticMarketingRoutePath(normalizedPath)) {
		return seoByPath[normalizedPath];
	}

	return seoByPath["/"];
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

	const blogPost = getBlogPostByPath(normalizedPath);

	if (blogPost) {
		const article = {
			"@context": "https://schema.org",
			"@type": "BlogPosting",
			headline: blogPost.title,
			description: blogPost.description,
			url: canonicalUrl,
			datePublished: blogPost.publishedAt,
			dateModified: blogPost.updatedAt ?? blogPost.publishedAt,
			author: {
				"@type": "Organization",
				name: SITE_NAME,
				url: SITE_URL,
			},
			publisher: {
				"@type": "Organization",
				name: SITE_NAME,
				logo: {
					"@type": "ImageObject",
					url: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
				},
			},
			image: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
			mainEntityOfPage: canonicalUrl,
			keywords: [blogPost.primaryKeyword, ...blogPost.secondaryKeywords],
		};
		const faq = blogPost.faq?.length
			? {
					"@context": "https://schema.org",
					"@type": "FAQPage",
					mainEntity: blogPost.faq.map((item) => ({
						"@type": "Question",
						name: item.question,
						acceptedAnswer: {
							"@type": "Answer",
							text: item.answer,
						},
					})),
				}
			: null;

		return faq ? [organization, webPage, article, faq] : [organization, webPage, article];
	}

	if (normalizedPath === "/support") {
		return [
			organization,
			webPage,
			{
				"@context": "https://schema.org",
				"@type": "FAQPage",
				mainEntity: supportFaqs.map((faq) => ({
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
		normalizedPath === "/pricing" ||
		normalizedPath === "/privacy" ||
		normalizedPath === "/support" ||
		normalizedPath === "/terms" ||
		normalizedPath === "/forgot-permission-slip" ||
		normalizedPath === "/coparenting-school-emails" ||
		normalizedPath === "/buried-in-paragraph-6" ||
		normalizedPath === "/blog"
	) {
		return normalizedPath;
	}

	if (blogPosts.some((post) => normalizedPath === `/blog/${post.slug}`)) {
		return normalizedPath as `/blog/${string}`;
	}

	return "/";
}

function getBlogPostSeo(post: BlogPost): SeoMetadata {
	return {
		canonicalPath: `/blog/${post.slug}`,
		description: post.description,
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: `${post.metaTitle} | Solenne`,
		type: "article",
	};
}

function isStaticMarketingRoutePath(
	pathname: MarketingRoutePath,
): pathname is StaticMarketingRoutePath {
	return (
		pathname === "/" ||
		pathname === "/pricing" ||
		pathname === "/privacy" ||
		pathname === "/support" ||
		pathname === "/terms" ||
		pathname === "/forgot-permission-slip" ||
		pathname === "/coparenting-school-emails" ||
		pathname === "/buried-in-paragraph-6"
	);
}
