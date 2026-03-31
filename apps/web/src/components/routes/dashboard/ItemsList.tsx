import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { Badge } from "@/components/ui/badge";

interface ItemsListProps {
	householdId: Id<"households">;
}

function formatDueDate(dueAt: number): string {
	const date = new Date(dueAt);
	const now = new Date();
	const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

	if (diffDays < 0) return "Overdue";
	if (diffDays === 0) return "Today";
	if (diffDays === 1) return "Tomorrow";
	if (diffDays < 7) return `In ${diffDays} days`;
	return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const TYPE_LABELS: Record<string, string> = {
	task: "Task",
	event: "Event",
	deadline: "Deadline",
	payment: "Payment",
	form: "Form",
	pickup: "Pickup",
	bring: "Bring",
	other: "Other",
};

export function ItemsList({ householdId }: ItemsListProps) {
	const items = useQuery(api.items.listByHousehold, { householdId });

	if (items === undefined) return null;

	return (
		<section>
			<h2 className="text-lg font-medium mb-3">Upcoming</h2>
			{items.length === 0 ? (
				<p className="text-sm text-muted-foreground">
					No items yet. Connect an email source to start extracting tasks and events.
				</p>
			) : (
				<div className="flex flex-col gap-2">
					{items.map((item) => (
						<div
							key={item._id}
							className="flex items-start justify-between gap-4 py-2 border-b last:border-b-0"
						>
							<div className="flex items-start gap-2 min-w-0">
								<Badge variant="outline" className="shrink-0 text-xs capitalize">
									{TYPE_LABELS[item.type] ?? item.type}
								</Badge>
								<span className="text-sm truncate">{item.title}</span>
							</div>
							{item.dueAt !== undefined && (
								<span className="text-xs text-muted-foreground shrink-0">
									{formatDueDate(item.dueAt)}
								</span>
							)}
						</div>
					))}
				</div>
			)}
		</section>
	);
}
