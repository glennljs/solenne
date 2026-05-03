import { Check } from "lucide-react";

interface ArticleChecklistProps {
	items: string[];
	title: string;
}

export function ArticleChecklist({ items, title }: ArticleChecklistProps) {
	return (
		<div className="my-7 rounded-xl border border-oat bg-oat-light/50 px-5 py-5 md:px-6">
			<p className="m-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-sage">
				Checklist
			</p>
			<p className="mt-1.5 mb-0 font-display text-[1.125rem] font-medium leading-snug text-espresso">
				{title}
			</p>
			<ul className="mt-4 mb-0 grid gap-2.5 p-0">
				{items.map((item) => (
					<li
						className="flex items-start gap-3 text-[0.9375rem] leading-relaxed text-espresso-75"
						key={item}
					>
						<span
							aria-hidden="true"
							className="mt-[0.2rem] flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage text-white"
						>
							<Check size={12} strokeWidth={3} />
						</span>
						{item}
					</li>
				))}
			</ul>
		</div>
	);
}
