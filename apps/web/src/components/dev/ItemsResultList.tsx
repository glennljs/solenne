import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Card, ReviewListRow, SectionHeader, StatusPill } from "@solenne/ui";
import { useQuery } from "convex/react";
import { formatTimestamp } from "./devShared";

const STATUS_TONE: Record<string, "neutral" | "success" | "warning"> = {
	new: "warning",
	active: "neutral",
	done: "success",
};

export function ItemsResultList({
	householdId,
}: {
	householdId: Id<"households">;
}) {
	const items = useQuery(api.items.listByHousehold, { householdId, limit: 50 });

	return (
		<Card>
			<div className="space-y-3">
				<SectionHeader
					count={items?.length ?? 0}
					description="items.listByHousehold — reactive; reflects creates/updates from either panel"
					size="lg"
					title="Household items"
				/>
				{items === undefined ? (
					<p className="text-sm text-espresso-50">loading…</p>
				) : items.length === 0 ? (
					<p className="text-sm text-espresso-50">No items yet.</p>
				) : (
					<div className="space-y-2">
						{items.map((item) => (
							<ReviewListRow
								key={item._id}
								meta={`${item.type} · ${item.actionability} · ${formatTimestamp(item.primaryDateAt)}`}
								title={item.title}
								trailing={
									<StatusPill tone={STATUS_TONE[item.status] ?? "neutral"}>
										{item.status}
									</StatusPill>
								}
							/>
						))}
					</div>
				)}
			</div>
		</Card>
	);
}
