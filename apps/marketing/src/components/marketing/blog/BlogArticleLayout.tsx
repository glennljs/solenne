import { ArrowRight, ChevronDown, Clock } from "lucide-react";

import type { BlogBlock, BlogPost } from "@/content/blog";

import { ArticleCallout } from "./ArticleCallout";
import { ArticleChecklist } from "./ArticleChecklist";
import { BlogCTA } from "./BlogCTA";

interface BlogArticleLayoutProps {
	post: BlogPost;
	relatedPosts: BlogPost[];
}

function formatDate(value: string) {
	return new Intl.DateTimeFormat("en", {
		day: "numeric",
		month: "long",
		year: "numeric",
	}).format(new Date(`${value}T00:00:00Z`));
}

function getReadingTimeMinutes(post: BlogPost) {
	const text = post.sections
		.flatMap((section) =>
			section.blocks.map((block) =>
				block.kind === "paragraph"
					? block.body
					: block.kind === "callout"
						? `${block.title} ${block.body}`
						: `${block.title} ${block.items.join(" ")}`,
			),
		)
		.join(" ");
	const words = text.split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.round(words / 200));
}

function renderBlock(block: BlogBlock) {
	if (block.kind === "checklist") {
		return (
			<ArticleChecklist
				items={block.items}
				key={`${block.kind}-${block.title}`}
				title={block.title}
			/>
		);
	}

	if (block.kind === "callout") {
		return (
			<ArticleCallout
				body={block.body}
				key={`${block.kind}-${block.title}`}
				title={block.title}
			/>
		);
	}

	return (
		<p
			className="text-[1.0625rem] leading-[1.8] text-espresso-75"
			key={block.body}
		>
			{block.body}
		</p>
	);
}

function RelatedArticles({ posts }: { posts: BlogPost[] }) {
	if (!posts.length) {
		return null;
	}

	return (
		<section className="mt-14 border-t border-oat pt-10">
			<p className="text-[11px] font-medium uppercase tracking-[0.12em] text-sage">
				Related articles
			</p>
			<h2 className="mt-2 font-display text-xl font-medium tracking-tight text-espresso md:text-2xl">
				Keep building the system
			</h2>
			<div className="mt-5 grid gap-4">
				{posts.map((relatedPost) => {
					const readingTime = getReadingTimeMinutes(relatedPost);

					return (
						<a
							className="group block rounded-lg border border-oat bg-surface p-4 no-underline transition-colors hover:border-stone"
							href={`/blog/${relatedPost.slug}`}
							key={relatedPost.slug}
						>
							<div className="flex flex-wrap items-center gap-2 text-xs">
								{relatedPost.tags.map((tag, i) => (
									<span className="font-medium text-sage" key={tag}>
										{i > 0 && (
											<span aria-hidden="true" className="mr-2 text-stone">
												·
											</span>
										)}
										{tag}
									</span>
								))}
								<span aria-hidden="true" className="text-stone">
									·
								</span>
								<span className="inline-flex items-center gap-1 text-espresso-50">
									<Clock aria-hidden="true" size={11} strokeWidth={2} />
									{readingTime} min
								</span>
							</div>
							<h3 className="mt-3 font-display text-lg font-medium leading-snug tracking-tight text-espresso-75 transition-colors group-hover:text-sage-dark">
								{relatedPost.title}
							</h3>
							<p className="mt-2 text-[0.9375rem] leading-relaxed text-espresso-50">
								{relatedPost.summary}
							</p>
							<span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-sage-dark">
								Read article
								<ArrowRight
									aria-hidden="true"
									className="transition-transform group-hover:translate-x-0.5"
									size={14}
									strokeWidth={2}
								/>
							</span>
						</a>
					);
				})}
			</div>
		</section>
	);
}

export function BlogArticleLayout({ post, relatedPosts }: BlogArticleLayoutProps) {
	const readingTime = getReadingTimeMinutes(post);

	return (
		<article>
			{/* Header */}
			<header className="border-b border-oat px-6 pt-14 pb-10 md:px-8 md:pt-20 md:pb-14">
				<div className="mx-auto max-w-5xl">
					<a
						className="inline-flex items-center gap-1.5 text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
						href="/blog"
					>
						<span aria-hidden="true">←</span> Blog
					</a>
					<div className="mt-5 flex flex-wrap gap-x-2.5 gap-y-1">
						{post.tags.map((tag, i) => (
							<span key={tag}>
								{i > 0 && (
									<span aria-hidden="true" className="mr-2.5 text-stone">
										·
									</span>
								)}
								<span className="text-xs font-medium text-sage">{tag}</span>
							</span>
						))}
					</div>
					<h1 className="mt-2.5 max-w-[44rem] font-display text-3xl font-medium leading-[1.15] tracking-tight text-espresso md:text-[2.5rem]">
						{post.title}
					</h1>
					<p className="mt-4 max-w-[38rem] text-lg leading-relaxed text-espresso-50">
						{post.summary}
					</p>
					<div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-espresso-50">
						<span>Published {formatDate(post.publishedAt)}</span>
						{post.updatedAt ? (
							<>
								<span aria-hidden="true" className="text-stone">
									·
								</span>
								<span>Updated {formatDate(post.updatedAt)}</span>
							</>
						) : null}
						<span aria-hidden="true" className="text-stone">
							·
						</span>
						<span className="inline-flex items-center gap-1.5">
							<Clock aria-hidden="true" size={13} strokeWidth={2} />
							{readingTime} min read
						</span>
					</div>
				</div>
			</header>

			{/* Body */}
			<div className="mx-auto max-w-5xl px-6 py-12 md:grid md:grid-cols-[minmax(0,42rem)_1fr] md:gap-16 md:px-8 md:py-16">
				{/* Article content */}
				<div className="min-w-0">
					{post.sections.map((section) => (
						<section className="mt-12 first:mt-0" key={section.heading}>
							<h2 className="font-display text-xl font-medium leading-tight tracking-tight text-espresso md:text-2xl">
								{section.heading}
							</h2>
							<div className="mt-4 grid gap-4">
								{section.blocks.map(renderBlock)}
							</div>
						</section>
					))}

					{post.faq?.length ? (
						<section className="mt-14 border-t border-oat pt-10">
							<p className="text-[11px] font-medium uppercase tracking-[0.12em] text-sage">
								FAQ
							</p>
							<h2 className="mt-2 font-display text-xl font-medium tracking-tight text-espresso md:text-2xl">
								Questions parents ask
							</h2>
							<div className="mt-5 grid gap-1.5">
								{post.faq.map((faq) => (
									<details
										className="group overflow-hidden rounded-lg border border-oat bg-surface transition-colors open:border-oat"
										key={faq.question}
									>
										<summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 text-left text-[0.9375rem] font-medium text-espresso [&::-webkit-details-marker]:hidden">
											<span>{faq.question}</span>
											<ChevronDown
												aria-hidden="true"
												className="shrink-0 text-stone transition-transform group-open:rotate-180"
												size={15}
												strokeWidth={2}
											/>
										</summary>
										<div className="px-4 pb-4">
											<p className="m-0 text-sm leading-relaxed text-espresso-75">
												{faq.answer}
											</p>
										</div>
									</details>
								))}
							</div>
						</section>
					) : null}

					<div className="mt-14">
						<BlogCTA cta={post.cta} />
					</div>

					<RelatedArticles posts={relatedPosts} />
				</div>

				{/* Sidebar */}
				<aside className="hidden md:block">
					<div className="sticky top-28 space-y-8">
						<div>
							<p className="text-[11px] font-medium uppercase tracking-[0.12em] text-espresso-50">
								Keep reading
							</p>
							<nav className="mt-3 grid gap-2">
								{post.internalLinks.map((link) => (
									<a
										className="text-sm leading-snug text-espresso-50 no-underline transition-colors hover:text-espresso"
										href={link.href}
										key={link.href}
									>
										{link.label}
									</a>
								))}
							</nav>
						</div>
						{relatedPosts.length ? (
							<div>
								<p className="text-[11px] font-medium uppercase tracking-[0.12em] text-espresso-50">
									More articles
								</p>
								<div className="mt-3 grid gap-2">
									{relatedPosts.map((relatedPost) => (
										<a
											className="text-sm leading-snug text-espresso-50 no-underline transition-colors hover:text-espresso"
											href={`/blog/${relatedPost.slug}`}
											key={relatedPost.slug}
										>
											{relatedPost.title}
										</a>
									))}
								</div>
							</div>
						) : null}
					</div>
				</aside>
			</div>
		</article>
	);
}
