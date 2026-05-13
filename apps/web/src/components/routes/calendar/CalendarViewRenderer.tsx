import type { Id } from "@convex/_generated/dataModel";
import type { CalendarItem, ViewMode } from "./calendarTypes";
import { DayCalendar } from "./DayCalendar";
import { MonthCalendar } from "./MonthCalendar";
import { WeekCalendar } from "./WeekCalendar";

type CalendarViewRendererProps = {
	view: ViewMode;
	currentMonth: Date;
	currentWeekDate: Date;
	currentDayDate: Date;
	today: Date;
	itemsByDate: Map<string, CalendarItem[]>;
	onOpenItem: (itemId: Id<"items">, view: ViewMode) => void;
	onCreateItem: (date: Date) => void;
	onZoomToDay: (date: Date) => void;
};

export const CalendarViewRenderer = ({
	view,
	currentMonth,
	currentWeekDate,
	currentDayDate,
	today,
	itemsByDate,
	onOpenItem,
	onCreateItem,
	onZoomToDay,
}: CalendarViewRendererProps) => {
	if (view === "month") {
		return (
			<MonthCalendar
				currentMonth={currentMonth}
				today={today}
				itemsByDate={itemsByDate}
				onOpenItem={(itemId) => onOpenItem(itemId, "month")}
				onCreateItem={onCreateItem}
				onZoomToDay={onZoomToDay}
			/>
		);
	}

	if (view === "week") {
		return (
			<WeekCalendar
				weekDate={currentWeekDate}
				today={today}
				itemsByDate={itemsByDate}
				onOpenItem={(itemId) => onOpenItem(itemId, "week")}
				onCreateItem={onCreateItem}
				onZoomToDay={onZoomToDay}
			/>
		);
	}

	return (
		<DayCalendar
			dayDate={currentDayDate}
			today={today}
			itemsByDate={itemsByDate}
			onOpenItem={(itemId) => onOpenItem(itemId, "day")}
			onCreateItem={onCreateItem}
		/>
	);
};
