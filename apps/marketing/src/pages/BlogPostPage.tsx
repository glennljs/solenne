import { BlogArticleLayout } from "@/components/marketing/blog/BlogArticleLayout";
import { getBlogPostBySlug, getRelatedBlogPosts } from "@/content/blog";
import { MarketingLayout } from "@/components/shared/MarketingLayout";

interface BlogPostPageProps {
	slug: string;
}

export function BlogPostPage({ slug }: BlogPostPageProps) {
	const post = getBlogPostBySlug(slug);

	if (!post) {
		return null;
	}

	const relatedPosts = getRelatedBlogPosts(post);

	return (
		<MarketingLayout page="blog">
			<BlogArticleLayout post={post} relatedPosts={relatedPosts} />
		</MarketingLayout>
	);
}
