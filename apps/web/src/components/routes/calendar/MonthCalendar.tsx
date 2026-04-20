import { getMonthLabel } from "./calendarModel";
import type {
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
};

export const MonthCalendar = ({
	currentMonth,
	today,
	itemsByDate,
	onOpenItem,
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
		/>
	</section>
);
