import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import type { DrawerState } from "./calendarTypes";

type CalendarPlanningDrawerProps = {
	drawerState: DrawerState;
	onClose: () => void;
};

export const CalendarPlanningDrawer = ({
	drawerState,
	onClose,
}: CalendarPlanningDrawerProps) =>
	drawerState.type === "item" ? (
		<PlanningItemDrawer
			mode="item"
			itemId={drawerState.itemId}
			open
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		/>
	) : null;
