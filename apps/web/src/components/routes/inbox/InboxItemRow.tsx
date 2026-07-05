import type { Id } from "@convex/_generated/dataModel";
import type { ComponentType, ReactNode } from "react";
import { KidTagChip } from "@/components/kids/KidTagChip";
import { useKidTags } from "@/lib/kidTags";
import { InboxRowActionMenu } from "./InboxRowActionMenu";
import { getDotClass } from "./inboxDisplay";
import type { InboxItem } from "./inboxTypes";

export type InboxRowQuickActionMenuOption = {
	key: string;
	label: string;
	onSelect: (itemId: Id<"items">) => void;
};

export type InboxRowQuickAction = {
	key: string;
	label: string;
	icon: ComponentType<{ className?: string }>;
	onClick?: (itemId: Id<"items">) => void;
	menu?: InboxRowQuickActionMenuOption[];
	tone?: "neutral" | "success" | "muted";
	disabled?: boolean;
	pending?: boolean;
};

type InboxItemRowProps = {
	item: InboxItem;
	assigneeLabel: string | null;
	isMine?: boolean;
	children: ReactNode;
	onOpenItem: (itemId: Id<"items">) => void;
	onPrefetchItem?: (itemId: Id<"items">) => void;
	quickActions?: InboxRowQuickAction[];
};

const ACTION_TONE: Record<NonNullable<InboxRowQuickAction["tone"]>, string> = {
	neutral: "text-espresso-50 hover:bg-oat-light hover:text-espresso",
	success: "text-sage hover:bg-sage/10",
	muted: "text-espresso-50 hover:bg-oat-light hover:text-espresso",
};

export const InboxItemRow = ({
	item,
	assigneeLabel,
	isMine,
	children,
	onOpenItem,
	onPrefetchItem,
	quickActions,
}: InboxItemRowProps) => {
	const handlePrefetch = () => onPrefetchItem?.(item._id);
	const { kidById } = useKidTags();
	const kid = item.kidId ? kidById.get(item.kidId) : undefined;
	const showAssigneePill = isMine || assigneeLabel !== null;
	const assigneePillClass = isMine
		? "bg-sage/15 text-sage-dark"
		: "bg-oat-light text-espresso-50";
	const assigneePillText = isMine ? "You" : assigneeLabel;

	return (
		<div className="group flex items-center gap-2 px-5 py-3 transition-colors hover:bg-surface-hover focus-within:bg-surface-hover">
			<button
				type="button"
				onClick={() => onOpenItem(item._id)}
				onMouseEnter={handlePrefetch}
				onFocus={handlePrefetch}
				onTouchStart={handlePrefetch}
				className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 border-none bg-transparent p-0 text-left"
			>
				<div
					className={`h-2 w-2 shrink-0 rounded-full ${getDotClass(item.type)}`}
				/>
				<div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
					<p className="m-0 line-clamp-2 min-w-0 text-sm font-medium break-words text-espresso sm:line-clamp-1 sm:flex-1">
						{item.title}
					</p>
					<div className="min-w-0 sm:shrink-0 sm:text-right">{children}</div>
				</div>
			</button>
			{kid ? (
				<span className="hidden shrink-0 sm:inline-flex">
					<KidTagChip kid={kid} />
				</span>
			) : null}
			{showAssigneePill ? (
				<span
					className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${assigneePillClass}`}
				>
					{assigneePillText}
				</span>
			) : null}
			{quickActions && quickActions.length > 0 ? (
				<div className="flex shrink-0 items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
					{quickActions.map((action) => {
						const Icon = action.icon;
						const tone = ACTION_TONE[action.tone ?? "neutral"];
						if (action.menu) {
							return (
								<InboxRowActionMenu
									key={action.key}
									action={action}
									itemId={item._id}
									toneClass={tone}
								/>
							);
						}
						return (
							<button
								key={action.key}
								type="button"
								aria-label={action.label}
								title={action.label}
								disabled={action.disabled || action.pending}
								onMouseEnter={handlePrefetch}
								onFocus={handlePrefetch}
								onTouchStart={handlePrefetch}
								onClick={(event) => {
									event.stopPropagation();
									action.onClick?.(item._id);
								}}
								className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-none bg-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${tone}`}
							>
								<Icon className="h-3.5 w-3.5" />
							</button>
						);
					})}
				</div>
			) : null}
		</div>
	);
};
