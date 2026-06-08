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
export const BLOG_AUTHOR_NAME = "The Solenne Team";

export type StaticMarketingRoutePath =
	| "/"
	| "/pricing"
	| "/privacy"
	| "/support"
	| "/terms"
	| "/about"
	| "/forgot-permission-slip"
	| "/coparenting-school-emails"
	| "/buried-in-paragraph-6"
	| "/v2";

export type MarketingRoutePath =
	| StaticMarketingRoutePath
	| "/blog"
	| `/blog/${string}`;

// Static sub-pages (everything except "/" and the blog routes). Used to keep
// route normalization, known-path detection, and SEO lookups in sync.
const staticSubPagePaths = [
	"/pricing",
	"/privacy",
	"/support",
	"/terms",
	"/about",
	"/forgot-permission-slip",
	"/coparenting-school-emails",
	"/buried-in-paragraph-6",
	"/v2",
] as const;

export const marketingRoutePaths: MarketingRoutePath[] = [
	"/",
	...staticSubPagePaths,
	"/blog",
	...blogRoutePaths,
];

// SEO metadata for the synthetic 404 page. Prerendered to dist/404.html and
// served by Netlify (with a real 404 status) for any unmatched path, so stray
// URLs no longer resolve to an indexable copy of the homepage.
export const notFoundSeo: SeoMetadata = {
	canonicalPath: "/404",
	description:
		"The page you were looking for could not be found. Head back to Solenne to turn family emails into a shared plan.",
	imagePath: DEFAULT_OG_IMAGE_PATH,
	noindex: true,
	title: "Page Not Found | Solenne",
	type: "website",
};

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
		title: "Pricing — Free for Early Households | Solenne",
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
	"/about": {
		canonicalPath: "/about",
		description:
			"Solenne turns school emails, forms, deadlines, and family messages into a shared household plan. Learn what we build, who it's for, and why it exists.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "About Solenne | The Family Email-to-Calendar System",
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
			"School newsletters bury key dates in paragraphs of fluff. Solenne reads every line and surfaces the dates, forms, and fees onto your family calendar.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		title: "The Date Was in Paragraph 6 | Solenne",
		type: "website",
	},
	// Alternate "Sol agent" landing page for ad A/B testing. Pre-rendered so ads
	// can link straight to it, but noindex (and excluded from the sitemap) so it
	// never competes with the homepage for organic search.
	"/v2": {
		canonicalPath: "/v2",
		description:
			"Meet Sol, the AI assistant inside Solenne for family life. Ask Sol what's due, tell it what to add, hand off who does what — it drafts every change and waits for your okay. Your inbox feeds it automatically. Free during early beta.",
		imagePath: DEFAULT_OG_IMAGE_PATH,
		noindex: true,
		title: "Solenne — The family assistant you can just talk to",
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

export type SitemapEntry = { loc: string; lastmod?: string };

/**
 * Sitemap entries for every known marketing route. Blog posts carry a
 * `lastmod` derived from `updatedAt ?? publishedAt`; static pages omit it
 * (lastmod is optional per URL). Generated at build time so the sitemap can
 * never drift from the actual routes or post dates. Noindex routes (e.g. ad
 * A/B variants) are pre-rendered but kept out of the sitemap.
 */
export function getSitemapEntries(): SitemapEntry[] {
	return marketingRoutePaths
		.filter((path) => !getSeoMetadata(path).noindex)
		.map((path) => {
			const blogPost = getBlogPostByPath(path);
			const lastmod = blogPost
				? blogPost.updatedAt ?? blogPost.publishedAt
				: undefined;
			return { loc: absoluteUrl(path), lastmod };
		});
}

export function getSeoMetadata(pathname: string) {
	if (!isKnownMarketingPath(pathname)) {
		return notFoundSeo;
	}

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
	const organization = {
		"@context": "https://schema.org",
		"@type": "Organization",
		name: SITE_NAME,
		url: SITE_URL,
		logo: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
	};

	// Unmatched paths render the 404 page; emit only the Organization entity so
	// the not-found page carries no page-specific structured data.
	if (!isKnownMarketingPath(pathname)) {
		return [organization];
	}

	const normalizedPath = normalizeMarketingPath(pathname);
	const canonicalUrl = absoluteUrl(normalizedPath);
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

	const breadcrumb = getBreadcrumb(normalizedPath);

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
				name: BLOG_AUTHOR_NAME,
				url: absoluteUrl("/about"),
			},
			publisher: {
				"@type": "Organization",
				name: SITE_NAME,
				logo: {
					"@type": "ImageObject",
					url: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
				},
			},
			image: absoluteUrl(blogPost.coverImage ?? DEFAULT_OG_IMAGE_PATH),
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

		const articleGraph: Record<string, unknown>[] = [
			organization,
			webPage,
			article,
		];
		if (breadcrumb) articleGraph.push(breadcrumb);
		if (faq) articleGraph.push(faq);
		return articleGraph;
	}

	if (normalizedPath === "/support") {
		const supportGraph: Record<string, unknown>[] = [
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
		if (breadcrumb) supportGraph.push(breadcrumb);
		return supportGraph;
	}

	if (normalizedPath !== "/") {
		return breadcrumb ? [organization, webPage, breadcrumb] : [organization, webPage];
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
		normalizedPath === "/blog" ||
		(staticSubPagePaths as readonly string[]).includes(normalizedPath)
	) {
		return normalizedPath as MarketingRoutePath;
	}

	if (blogPosts.some((post) => normalizedPath === `/blog/${post.slug}`)) {
		return normalizedPath as `/blog/${string}`;
	}

	return "/";
}

/**
 * Whether `pathname` maps to a real, prerendered marketing route. Used to
 * route stray URLs to the 404 page instead of silently rendering the homepage.
 */
export function isKnownMarketingPath(pathname: string): boolean {
	const normalizedPath = pathname.trim().replace(/\/+$/, "") || "/";

	if (
		normalizedPath === "/" ||
		normalizedPath === "/blog" ||
		(staticSubPagePaths as readonly string[]).includes(normalizedPath)
	) {
		return true;
	}

	return blogPosts.some((post) => normalizedPath === `/blog/${post.slug}`);
}

/**
 * BreadcrumbList for non-home pages. Blog posts get Home › Blog › Post; every
 * other sub-page gets Home › Page. Returns null for the homepage.
 */
function getBreadcrumb(normalizedPath: MarketingRoutePath) {
	if (normalizedPath === "/") {
		return null;
	}

	const items: { name: string; item: string }[] = [
		{ name: "Home", item: SITE_URL },
	];

	const blogPost = getBlogPostByPath(normalizedPath);
	if (blogPost) {
		items.push({ name: "Blog", item: absoluteUrl("/blog") });
		items.push({ name: blogPost.title, item: absoluteUrl(normalizedPath) });
	} else {
		// Use the page-name portion of the title (before the " | Solenne"
		// suffix) so breadcrumbs read as short labels, not full title tags.
		const pageName = getSeoMetadata(normalizedPath).title.split(" | ")[0];
		items.push({ name: pageName, item: absoluteUrl(normalizedPath) });
	}

	return {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: items.map((entry, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name: entry.name,
			item: entry.item,
		})),
	};
}

function getBlogPostSeo(post: BlogPost): SeoMetadata {
	return {
		canonicalPath: `/blog/${post.slug}`,
		description: post.description,
		imagePath: post.coverImage ?? DEFAULT_OG_IMAGE_PATH,
		title: `${post.metaTitle} | Solenne`,
		type: "article",
	};
}

function isStaticMarketingRoutePath(
	pathname: MarketingRoutePath,
): pathname is StaticMarketingRoutePath {
	return (
		pathname === "/" ||
		(staticSubPagePaths as readonly string[]).includes(pathname)
	);
}
