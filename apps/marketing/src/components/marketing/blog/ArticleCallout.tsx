interface ArticleCalloutProps {
	body: string;
	title: string;
}

export function ArticleCallout({ body, title }: ArticleCalloutProps) {
	return (
		<aside className="my-7 border-l-2 border-sage pl-5">
			<p className="m-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-sage">
				{title}
			</p>
			<p className="mt-1.5 mb-0 text-[1.0625rem] leading-[1.75] text-espresso-75">
				{body}
			</p>
		</aside>
	);
}
