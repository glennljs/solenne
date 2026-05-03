import { ArrowRight, Clock } from "lucide-react";

import { blogPosts, type BlogPost } from "@/content/blog";
import { MarketingLayout } from "@/components/shared/MarketingLayout";

function formatDate(value: string) {
	return new Intl.DateTimeFormat("en", {
		day: "numeric",
		month: "short",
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
	return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));
}

export function BlogIndexPage() {
	return (
		<MarketingLayout page="blog">
			<div className="mx-auto max-w-2xl px-6 md:px-8">
				<div className="border-b border-oat pt-14 pb-12 md:pt-20 md:pb-16">
					<p className="text-xs font-medium uppercase tracking-[0.12em] text-sage">
						Solenne Blog
					</p>
					<h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-espresso md:text-5xl md:leading-[1.08]">
						Practical systems for school emails and household logistics.
					</h1>
					<p className="mt-4 text-base leading-relaxed text-espresso-50 md:text-lg">
						Field-tested ways to catch dates, forms, fees, and reminders before
						they become last-minute scrambles.
					</p>
				</div>

				<div className="divide-y divide-oat pb-20">
					{blogPosts.map((post) => {
						const readingTime = getReadingTimeMinutes(post);
						return (
							<a
								className="group block py-9 no-underline"
								href={`/blog/${post.slug}`}
								key={post.slug}
							>
								<div className="flex flex-wrap items-center gap-2 text-xs">
									{post.tags.map((tag, i) => (
										<span className="font-medium text-sage" key={tag}>
											{i > 0 && (
												<span
													aria-hidden="true"
													className="mr-2 text-stone"
												>
													·
												</span>
											)}
											{tag}
										</span>
									))}
									<span aria-hidden="true" className="text-stone">
										·
									</span>
									<span className="text-espresso-50">
										{formatDate(post.publishedAt)}
									</span>
									<span aria-hidden="true" className="text-stone">
										·
									</span>
									<span className="inline-flex items-center gap-1 text-espresso-50">
										<Clock aria-hidden="true" size={11} strokeWidth={2} />
										{readingTime} min
									</span>
								</div>
								<h2 className="mt-3 font-display text-xl font-medium leading-snug tracking-tight text-espresso-75 transition-colors group-hover:text-sage-dark md:text-[1.375rem]">
									{post.title}
								</h2>
								<p className="mt-2 text-[0.9375rem] leading-relaxed text-espresso-50">
									{post.summary}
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
			</div>
		</MarketingLayout>
	);
}
