import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { CAPABILITY_SECTIONS } from "./askShared";

// "What can Solenne do?" disclosure for the empty state (PRD §9.4). Collapsed by
// default; expands to an emoji-sectioned capability list inline (no chat turn).
export const AskCapabilities = () => {
	const [open, setOpen] = useState(false);

	return (
		<div className="w-full space-y-2">
			<button
				type="button"
				aria-expanded={open}
				onClick={() => setOpen((current) => !current)}
				className="mx-auto inline-flex items-center gap-1 text-xs font-medium text-espresso-50 transition-colors hover:text-espresso"
			>
				What can Solenne do?
				<ChevronDown
					className={`h-3.5 w-3.5 transition-transform ${
						open ? "rotate-180" : ""
					}`}
				/>
			</button>
			{open ? (
				<div className="space-y-2.5 rounded-xl border border-oat bg-oat-light/50 p-3 text-left">
					{CAPABILITY_SECTIONS.map((section) => (
						<div key={section.title} className="flex gap-2.5 text-sm">
							<span aria-hidden className="leading-5">
								{section.emoji}
							</span>
							<div className="min-w-0">
								<p className="m-0 font-medium text-espresso">{section.title}</p>
								<p className="m-0 text-xs text-espresso-50">{section.detail}</p>
							</div>
						</div>
					))}
				</div>
			) : null}
		</div>
	);
};
