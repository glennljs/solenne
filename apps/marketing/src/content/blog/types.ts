export type BlogBlock =
	| {
			body: string;
			kind: "paragraph";
	  }
	| {
			items: string[];
			kind: "checklist";
			title: string;
	  }
	| {
			body: string;
			kind: "callout";
			title: string;
	  };

export type BlogSection = {
	blocks: BlogBlock[];
	heading: string;
};

export type BlogLink = {
	href: string;
	label: string;
};

export type BlogFaq = {
	answer: string;
	question: string;
};

export type BlogCta = {
	body: string;
	href: string;
	label: string;
	title: string;
};

export type BlogPost = {
	cta: BlogCta;
	description: string;
	faq?: BlogFaq[];
	internalLinks: BlogLink[];
	metaTitle: string;
	primaryKeyword: string;
	relatedPostSlugs?: string[];
	publishedAt: string;
	secondaryKeywords: string[];
	sections: BlogSection[];
	slug: string;
	summary: string;
	supportPath: string;
	tags: string[];
	title: string;
	updatedAt?: string;
	coverImage?: string;
	coverImageAlt?: string;
};
