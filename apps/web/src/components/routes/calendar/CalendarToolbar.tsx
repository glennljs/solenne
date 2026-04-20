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
		<CalendarViewToggle view={view} onViewChange={onViewChange} />
	</div>
);
