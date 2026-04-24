import { Button } from "@solenne/ui";
import { Plus } from "lucide-react";
import { CalendarRangeControls } from "./CalendarRangeControls";
import { CalendarViewToggle } from "./CalendarViewToggle";
import type { ViewMode } from "./calendarTypes";

type CalendarToolbarProps = {
	label: string;
	view: ViewMode;
	isRefreshing: boolean;
	onPrevious: () => void;
	onNext: () => void;
	onPrefetchPrevious: () => void;
	onPrefetchNext: () => void;
	onViewChange: (view: ViewMode) => void;
	onCreateItem: () => void;
};

export const CalendarToolbar = ({
	label,
	view,
	isRefreshing,
	onPrevious,
	onNext,
	onPrefetchPrevious,
	onPrefetchNext,
	onViewChange,
	onCreateItem,
}: CalendarToolbarProps) => (
	<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
		<CalendarRangeControls
			label={label}
			isRefreshing={isRefreshing}
			onPrevious={onPrevious}
			onNext={onNext}
			onPrefetchPrevious={onPrefetchPrevious}
			onPrefetchNext={onPrefetchNext}
		/>
		<div className="flex items-center justify-between gap-2 sm:justify-end">
			<CalendarViewToggle view={view} onViewChange={onViewChange} />
			<Button onClick={onCreateItem} size="sm" className="gap-1.5">
				<Plus className="h-4 w-4" />
				Create item
			</Button>
		</div>
	</div>
);
