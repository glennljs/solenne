import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

type InboxSectionTone = "alert" | "neutral" | "muted";

type InboxSectionProps = {
	title: string;
	subtitle?: string;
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
	{ card: string; header: string; count: string; title: string; subtitle: string }
> = {
	alert: {
		card: "border-type-deadline/25",
		header: "border-b-type-deadline/15 bg-type-deadline/[0.04]",
		count: "bg-type-deadline/12 text-type-deadline",
		title: "text-espresso",
		subtitle: "text-espresso-50",
	},
	neutral: {
		card: "border-oat",
		header: "border-b-oat",
		count: "bg-oat-light text-espresso-75",
		title: "text-espresso",
		subtitle: "text-espresso-50",
	},
	muted: {
		card: "border-oat-light",
		header: "border-b-oat-light bg-oat-light/30",
		count: "bg-oat text-espresso-50",
		title: "text-espresso-75",
		subtitle: "text-espresso-50",
	},
};

export const InboxSection = ({
	title,
	subtitle,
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
		<div
			className={`overflow-hidden rounded-xl border bg-surface ${styles.card}`}
		>
			<div
				className={`flex items-center gap-2 border-b px-5 py-4 ${styles.header}`}
			>
				{icon ? <span className="flex h-4 w-4 items-center">{icon}</span> : null}
				<div className="flex min-w-0 flex-1 flex-col">
					<h2
						className={`m-0 font-display text-base font-medium ${styles.title}`}
					>
						{title}
					</h2>
					{subtitle ? (
						<p className={`m-0 mt-0.5 text-xs ${styles.subtitle}`}>
							{subtitle}
						</p>
					) : null}
				</div>
				<span
					className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${styles.count}`}
				>
					{count}
				</span>
				{collapsible ? (
					<button
						type="button"
						onClick={() => setCollapsed((current) => !current)}
						aria-label={collapsed ? "Expand section" : "Collapse section"}
						aria-expanded={!collapsed}
						className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-espresso-50 transition-colors hover:bg-oat-light hover:text-espresso"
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
				<div className="divide-y divide-oat">{children}</div>
			) : emptyMessage ? (
				<div className="px-5 py-6">
					<p className="m-0 text-sm text-espresso-50">{emptyMessage}</p>
				</div>
			) : null}
		</div>
	);
};
