import { groupDueItemsByMonth } from "@solenne/items";
import { CalendarClock, ChevronDown } from "lucide-react";
import { Fragment, type ReactNode, useMemo, useState } from "react";
import { InboxSection } from "./InboxSection";
import type { InboxItem } from "./inboxTypes";

type NeedsActionSectionProps = {
	needsAction: InboxItem[];
	laterNeedsAction: InboxItem[];
	renderRow: (item: InboxItem) => ReactNode;
};

export const NeedsActionSection = ({
	needsAction,
	laterNeedsAction,
	renderRow,
}: NeedsActionSectionProps) => {
	const hasLater = laterNeedsAction.length > 0;
	const hasNoNearActions = needsAction.length === 0;
	const [expanded, setExpanded] = useState(false);
	const laterGroups = useMemo(
		() => groupDueItemsByMonth(laterNeedsAction),
		[laterNeedsAction],
	);

	return (
		<InboxSection
			title="Needs action"
			count={needsAction.length + laterNeedsAction.length}
			tone="neutral"
			icon={<CalendarClock className="h-4 w-4" />}
			emptyMessage="Nothing needs action."
		>
			{needsAction.map(renderRow)}
			{hasLater ? (
				<>
					{hasNoNearActions ? (
						<div className="px-4 py-3 text-sm text-espresso-50">
							No actions due in the next 7 days.
						</div>
					) : null}
					<button
						type="button"
						onClick={() => setExpanded((current) => !current)}
						aria-expanded={expanded}
						className="flex w-full cursor-pointer items-center justify-center gap-1.5 border-none bg-transparent px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-espresso-50 transition-colors hover:bg-oat-light hover:text-espresso"
					>
						{expanded
							? "Show fewer actions"
							: `Show ${laterNeedsAction.length} more action${
									laterNeedsAction.length === 1 ? "" : "s"
								}`}
						<ChevronDown
							className={`h-3.5 w-3.5 transition-transform ${
								expanded ? "rotate-180" : ""
							}`}
						/>
					</button>
					{expanded
						? laterGroups.map((group) => (
								<Fragment key={group.key}>
									<div className="bg-oat-light/60 px-4 py-1.5 text-[11px] font-medium uppercase tracking-wide text-espresso-50">
										{group.label}
									</div>
									{group.items.map(renderRow)}
								</Fragment>
							))
						: null}
				</>
			) : null}
		</InboxSection>
	);
};
