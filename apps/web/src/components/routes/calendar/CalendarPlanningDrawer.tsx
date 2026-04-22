import type { Id } from "@convex/_generated/dataModel";
import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import type { DrawerState } from "./calendarTypes";

type CalendarPlanningDrawerProps = {
	drawerState: DrawerState;
	householdId: Id<"households">;
	onClose: () => void;
};

export const CalendarPlanningDrawer = ({
	drawerState,
	householdId,
	onClose,
}: CalendarPlanningDrawerProps) => {
	if (drawerState.type === "item") {
		return (
			<PlanningItemDrawer
				mode="item"
				itemId={drawerState.itemId}
				source="calendar"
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
				mode="create"
				source="calendar"
				householdId={householdId}
				initialValues={
					drawerState.initialDay !== undefined
						? { allDay: true, startAt: drawerState.initialDay }
						: undefined
				}
				open
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
			/>
		);
	}

	return null;
};
