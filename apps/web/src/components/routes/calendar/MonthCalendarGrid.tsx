import { formatDateKey, getMonthGridDays } from "./calendarModel";
import type {
	CalendarDayCreateHandler,
	CalendarDayZoomHandler,
	CalendarItemOpenHandler,
	CalendarItemsByDate,
} from "./calendarTypes";
import { MonthDayCell } from "./MonthDayCell";

type MonthCalendarGridProps = {
	currentMonth: Date;
	today: Date;
	itemsByDate: CalendarItemsByDate;
	onOpenItem: CalendarItemOpenHandler;
	onCreateItem: CalendarDayCreateHandler;
	onZoomToDay: CalendarDayZoomHandler;
};

export const MonthCalendarGrid = ({
	currentMonth,
	today,
	itemsByDate,
	onOpenItem,
	onCreateItem,
	onZoomToDay,
}: MonthCalendarGridProps) => {
	const days = getMonthGridDays(currentMonth);
	const currentMonthIndex = currentMonth.getMonth();

	return (
		<div className="grid grid-cols-7">
			{days.map((date) => {
				const dateKey = formatDateKey(date);

				return (
					<MonthDayCell
						key={dateKey}
						date={date}
						today={today}
						isOutsideMonth={date.getMonth() !== currentMonthIndex}
						items={itemsByDate.get(dateKey) ?? []}
						onOpenItem={onOpenItem}
						onCreateItem={onCreateItem}
						onZoomToDay={onZoomToDay}
					/>
				);
			})}
		</div>
	);
};
