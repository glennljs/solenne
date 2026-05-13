import type { Id } from "@convex/_generated/dataModel";
import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";

export type InboxDrawerState =
	| { type: "closed" }
	| { type: "candidate"; candidate: CandidateReviewItemData }
	| { type: "item"; itemId: Id<"items"> }
	| { type: "create" };

type InboxPlanningDrawerHostProps = {
	drawerState: InboxDrawerState;
	householdId: Id<"households">;
	onClose: () => void;
};

export const InboxPlanningDrawerHost = ({
	drawerState,
	householdId,
	onClose,
}: InboxPlanningDrawerHostProps) => {
	if (drawerState.type === "candidate") {
		return (
			<PlanningItemDrawer
				source="inbox"
				mode="candidate"
				candidate={drawerState.candidate}
				open
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
			/>
		);
	}

	if (drawerState.type === "item") {
		return (
			<PlanningItemDrawer
				source="inbox"
				mode="item"
				itemId={drawerState.itemId}
				open
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
			/>
		);
	}

	if (drawerState.type === "create") {
		return (
			<PlanningItemDrawer
				source="inbox"
				mode="create"
				householdId={householdId}
				open
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
			/>
		);
	}

	return null;
};
