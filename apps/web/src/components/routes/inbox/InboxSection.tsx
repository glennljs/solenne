import { ChevronDown } from "lucide-react";
import { type ReactNode, useState } from "react";

type InboxSectionTone = "alert" | "neutral" | "muted";

type InboxSectionProps = {
	title: string;
	count: number;
	tone?: InboxSectionTone;
	icon?: ReactNode;
	emptyMessage?: string;
	collapsible?: boolean;
	defaultCollapsed?: boolean;
	children?: ReactNode;
};

const TONE_STYLES: Record<
	InboxSectionTone,
	{ count: string; title: string; icon: string }
> = {
	alert: {
		count: "bg-type-deadline/12 text-type-deadline",
		title: "text-espresso",
		icon: "text-type-deadline",
	},
	neutral: {
		count: "bg-oat-light text-espresso-75",
		title: "text-espresso",
		icon: "text-espresso-75",
	},
	muted: {
		count: "bg-oat text-espresso-50",
		title: "text-espresso-75",
		icon: "text-espresso-50",
	},
};

export const InboxSection = ({
	title,
	count,
	tone = "neutral",
	icon,
	emptyMessage,
	collapsible = false,
	defaultCollapsed = false,
	children,
}: InboxSectionProps) => {
	const [collapsed, setCollapsed] = useState(defaultCollapsed);
	const styles = TONE_STYLES[tone];
	const hasContent = count > 0;

	if (!hasContent && !emptyMessage) return null;

	return (
		<section>
			<div className="flex items-center gap-2 px-1 pb-2">
				{icon ? (
					<span className={`flex h-4 w-4 items-center ${styles.icon}`}>
						{icon}
					</span>
				) : null}
				<h2
					className={`m-0 font-display text-sm font-medium uppercase tracking-wide ${styles.title}`}
				>
					{title}
				</h2>
				<span
					className={`rounded-full px-2 py-0.5 text-xs font-medium ${styles.count}`}
				>
					{count}
				</span>
				{collapsible ? (
					<button
						type="button"
						onClick={() => setCollapsed((current) => !current)}
						aria-label={collapsed ? "Expand section" : "Collapse section"}
						aria-expanded={!collapsed}
						className="ml-auto flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-espresso-50 transition-colors hover:bg-oat-light hover:text-espresso"
					>
						<ChevronDown
							className={`h-4 w-4 transition-transform ${
								collapsed ? "-rotate-90" : ""
							}`}
						/>
					</button>
				) : null}
			</div>

			{collapsed ? null : hasContent ? (
				<div className="overflow-hidden divide-y divide-oat rounded-xl border border-oat bg-surface">
					{children}
				</div>
			) : emptyMessage ? (
				<div className="rounded-xl border border-dashed border-stone/60 px-5 py-4">
					<p className="m-0 text-sm text-espresso-50">{emptyMessage}</p>
				</div>
			) : null}
		</section>
	);
};
