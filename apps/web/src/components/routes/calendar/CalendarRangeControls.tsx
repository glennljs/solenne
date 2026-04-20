import { IconButton } from "@solenne/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CalendarRefreshIndicator } from "./CalendarRefreshIndicator";

type CalendarRangeControlsProps = {
	label: string;
	isRefreshing: boolean;
	onPrevious: () => void;
	onNext: () => void;
	onPrefetchPrevious: () => void;
	onPrefetchNext: () => void;
};

export const CalendarRangeControls = ({
	label,
	isRefreshing,
	onPrevious,
	onNext,
	onPrefetchPrevious,
	onPrefetchNext,
}: CalendarRangeControlsProps) => (
	<div className="flex min-w-0 items-center gap-3">
		<IconButton
			aria-label="Previous calendar range"
			onClick={onPrevious}
			onMouseEnter={onPrefetchPrevious}
			onFocus={onPrefetchPrevious}
			onTouchStart={onPrefetchPrevious}
			className="shrink-0 !border-oat !bg-surface !text-espresso-50 hover:!bg-oat-light"
			size="sm"
			variant="outline"
		>
			<ChevronLeft />
		</IconButton>

		<div className="flex min-w-0 items-center gap-2">
			<h2 className="m-0 truncate font-display text-xl font-medium text-espresso">
				{label}
			</h2>
			{isRefreshing ? <CalendarRefreshIndicator /> : null}
		</div>

		<IconButton
			aria-label="Next calendar range"
			onClick={onNext}
			onMouseEnter={onPrefetchNext}
			onFocus={onPrefetchNext}
			onTouchStart={onPrefetchNext}
			className="shrink-0 !border-oat !bg-surface !text-espresso-50 hover:!bg-oat-light"
			size="sm"
			variant="outline"
		>
			<ChevronRight />
		</IconButton>
	</div>
);
