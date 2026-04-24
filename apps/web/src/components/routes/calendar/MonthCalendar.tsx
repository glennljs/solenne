import { getMonthLabel } from "./calendarModel";
import type {
	CalendarDayCreateHandler,
	CalendarDayZoomHandler,
	CalendarItemOpenHandler,
	CalendarItemsByDate,
} from "./calendarTypes";
import { MonthCalendarGrid } from "./MonthCalendarGrid";
import { MonthWeekdayHeader } from "./MonthWeekdayHeader";

type MonthCalendarProps = {
	currentMonth: Date;
	today: Date;
	itemsByDate: CalendarItemsByDate;
	onOpenItem: CalendarItemOpenHandler;
	onCreateItem: CalendarDayCreateHandler;
	onZoomToDay: CalendarDayZoomHandler;
};

export const MonthCalendar = ({
	currentMonth,
	today,
	itemsByDate,
	onOpenItem,
	onCreateItem,
	onZoomToDay,
}: MonthCalendarProps) => (
	<section
		aria-label={`${getMonthLabel(currentMonth)} calendar`}
		className="overflow-hidden rounded-xl border border-oat bg-surface"
	>
		<MonthWeekdayHeader />
		<MonthCalendarGrid
			currentMonth={currentMonth}
			today={today}
			itemsByDate={itemsByDate}
			onOpenItem={onOpenItem}
			onCreateItem={onCreateItem}
			onZoomToDay={onZoomToDay}
		/>
	</section>
);
