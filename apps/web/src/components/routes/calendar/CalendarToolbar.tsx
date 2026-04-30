import { Button } from "@solenne/ui";
import { Plus } from "lucide-react";
import { CalendarRangeControls } from "./CalendarRangeControls";
import { CalendarViewToggle } from "./CalendarViewToggle";
import type { ViewMode } from "./calendarTypes";

type CalendarToolbarProps = {
	label: string;
	shortLabel?: string;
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
	shortLabel,
	view,
	isRefreshing,
	onPrevious,
	onNext,
	onPrefetchPrevious,
	onPrefetchNext,
	onViewChange,
	onCreateItem,
}: CalendarToolbarProps) => (
	<div className="flex flex-nowrap items-center gap-2 sm:justify-between sm:gap-4">
		<CalendarRangeControls
			label={label}
			shortLabel={shortLabel}
			isRefreshing={isRefreshing}
			onPrevious={onPrevious}
			onNext={onNext}
			onPrefetchPrevious={onPrefetchPrevious}
			onPrefetchNext={onPrefetchNext}
		/>
		<div className="ml-auto flex shrink-0 items-center gap-2 sm:ml-0">
			<CalendarViewToggle view={view} onViewChange={onViewChange} />
			<div className="hidden sm:block">
				<Button onClick={onCreateItem} size="sm" className="gap-1.5">
					<Plus className="h-4 w-4" />
					Create item
				</Button>
			</div>
		</div>
	</div>
);
