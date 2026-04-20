import type { Id } from "@convex/_generated/dataModel";
import type { ReactNode } from "react";
import { getDotClass } from "./inboxDisplay";
import type { InboxItem } from "./inboxTypes";

type InboxItemRowProps = {
	item: InboxItem;
	assigneeLabel: string | null;
	children: ReactNode;
	onOpenItem: (itemId: Id<"items">) => void;
	onPrefetchItem?: (itemId: Id<"items">) => void;
};

export const InboxItemRow = ({
	item,
	assigneeLabel,
	children,
	onOpenItem,
	onPrefetchItem,
}: InboxItemRowProps) => (
	<button
		type="button"
		onClick={() => onOpenItem(item._id)}
		onMouseEnter={() => onPrefetchItem?.(item._id)}
		onFocus={() => onPrefetchItem?.(item._id)}
		onTouchStart={() => onPrefetchItem?.(item._id)}
		className="flex w-full cursor-pointer items-center gap-3 border-none bg-transparent px-5 py-3 text-left transition-colors hover:bg-surface-hover"
	>
		<div
			className={`h-2 w-2 shrink-0 rounded-full ${getDotClass(item.type)}`}
		/>
		<div className="min-w-0 flex-1">
			<p className="m-0 truncate text-sm font-medium text-espresso">
				{item.title}
			</p>
			{children}
		</div>
		{assigneeLabel ? (
			<span className="shrink-0 rounded-full bg-oat-light px-2 py-0.5 text-xs text-espresso-50">
				{assigneeLabel}
			</span>
		) : null}
	</button>
);
