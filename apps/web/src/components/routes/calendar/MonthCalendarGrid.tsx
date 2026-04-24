import {
	calendarWeekdayLabels,
	formatDateKey,
	getDaysInMonth,
	getMondayOffset,
} from "./calendarModel";
import type {
	CalendarDayCreateHandler,
	CalendarDayZoomHandler,
	CalendarItemOpenHandler,
	CalendarItemsByDate,
} from "./calendarTypes";
import { MonthCalendarEmptyCell } from "./MonthCalendarEmptyCell";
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
	const monthYear = currentMonth.getFullYear();
	const monthIndex = currentMonth.getMonth();
	const startDayOffset = getMondayOffset(monthYear, monthIndex);
	const daysInMonth = getDaysInMonth(monthYear, monthIndex);
	const leadingEmptyCells = calendarWeekdayLabels.slice(0, startDayOffset);

	return (
		<div className="grid grid-cols-7">
			{leadingEmptyCells.map((day) => (
				<MonthCalendarEmptyCell key={`empty-${day}`} />
			))}

			{Array.from({ length: daysInMonth }, (_, index) => {
				const date = new Date(monthYear, monthIndex, index + 1);
				const dateKey = formatDateKey(date);

				return (
					<MonthDayCell
						key={dateKey}
						date={date}
						today={today}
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
