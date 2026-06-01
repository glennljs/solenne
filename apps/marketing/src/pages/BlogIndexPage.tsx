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

function PostMeta({
	post,
	readingTime,
}: {
	post: BlogPost;
	readingTime: number;
}) {
	const [primaryTag, ...remainingTags] = post.tags;
	return (
		<div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
			{primaryTag ? (
				<span className="rounded-full bg-sage-light px-2 py-0.5 font-medium text-sage-dark">
					{primaryTag}
				</span>
			) : null}
			{remainingTags.length ? (
				<span className="text-espresso-50">
					{remainingTags.join(" · ")}
				</span>
			) : null}
			{primaryTag || remainingTags.length ? (
				<span aria-hidden="true" className="text-stone">
					·
				</span>
			) : null}
			<span className="text-espresso-50">{formatDate(post.publishedAt)}</span>
			<span aria-hidden="true" className="text-stone">
				·
			</span>
			<span className="inline-flex items-center gap-1 text-espresso-50">
				<Clock aria-hidden="true" size={11} strokeWidth={2} />
				{readingTime} min
			</span>
		</div>
	);
}

export function BlogIndexPage() {
	const [featuredPost, ...remainingPosts] = blogPosts;

	return (
		<MarketingLayout page="blog">
			<div className="mx-auto max-w-3xl px-6 md:px-8">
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

				{featuredPost ? (
					<a
						className="group block border-b border-oat py-10 no-underline md:py-14"
						href={`/blog/${featuredPost.slug}`}
					>
						{featuredPost.coverImage ? (
							<img
								alt={featuredPost.coverImageAlt ?? featuredPost.title}
								className="mb-6 aspect-[16/9] w-full rounded-xl border border-oat object-cover"
								height={675}
								src={featuredPost.coverImage}
								width={1200}
							/>
						) : null}
						<p className="text-[11px] font-medium uppercase tracking-[0.12em] text-sage">
							Latest
						</p>
						<h2 className="mt-3 font-display text-2xl font-medium leading-[1.15] tracking-tight text-espresso transition-colors group-hover:text-sage-dark group-hover:underline group-hover:decoration-sage-dark/40 group-hover:underline-offset-[6px] md:text-[2rem]">
							{featuredPost.title}
						</h2>
						<p className="mt-3 text-[0.9375rem] leading-relaxed text-espresso-50 md:text-base">
							{featuredPost.summary}
						</p>
						<div className="mt-5">
							<PostMeta
								post={featuredPost}
								readingTime={getReadingTimeMinutes(featuredPost)}
							/>
						</div>
					</a>
				) : null}

				<div className="divide-y divide-oat pb-20">
					{remainingPosts.map((post) => {
						const readingTime = getReadingTimeMinutes(post);
						return (
							<a
								className="group flex gap-5 py-9 no-underline"
								href={`/blog/${post.slug}`}
								key={post.slug}
							>
								<div className="min-w-0 flex-1">
									<PostMeta post={post} readingTime={readingTime} />
									<h2 className="mt-3 font-display text-xl font-medium leading-snug tracking-tight text-espresso-75 transition-colors group-hover:text-sage-dark group-hover:underline group-hover:decoration-sage-dark/40 group-hover:underline-offset-4 md:text-[1.375rem]">
										{post.title}
										<ArrowRight
											aria-hidden="true"
											className="ml-1.5 inline-block translate-y-[-1px] text-stone opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-sage-dark group-hover:opacity-100"
											size={16}
											strokeWidth={2}
										/>
									</h2>
									<p className="mt-2 text-[0.9375rem] leading-relaxed text-espresso-50">
										{post.summary}
									</p>
								</div>
								{post.coverImage ? (
									<img
										alt={post.coverImageAlt ?? post.title}
										className="hidden aspect-[16/9] w-32 shrink-0 self-start rounded-lg border border-oat object-cover sm:block md:w-40"
										height={675}
										loading="lazy"
										src={post.coverImage}
										width={1200}
									/>
								) : null}
							</a>
						);
					})}
				</div>
			</div>
		</MarketingLayout>
	);
}
