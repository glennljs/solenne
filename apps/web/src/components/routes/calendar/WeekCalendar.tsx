import { formatDateKey, getWeekDays, getWeekLabel } from "./calendarModel";
import type {
	CalendarItemOpenHandler,
	CalendarItemsByDate,
} from "./calendarTypes";
import { WeekDayColumn } from "./WeekDayColumn";

type WeekCalendarProps = {
	weekDate: Date;
	today: Date;
	itemsByDate: CalendarItemsByDate;
	onOpenItem: CalendarItemOpenHandler;
};

export const WeekCalendar = ({
	weekDate,
	today,
	itemsByDate,
	onOpenItem,
}: WeekCalendarProps) => (
	<section
		aria-label={`${getWeekLabel(weekDate)} calendar week`}
		className="overflow-hidden rounded-xl border border-oat bg-surface"
	>
		<div className="grid grid-cols-7">
			{getWeekDays(weekDate).map((date, index) => (
				<WeekDayColumn
					key={formatDateKey(date)}
					date={date}
					index={index}
					today={today}
					itemsByDate={itemsByDate}
					onOpenItem={onOpenItem}
				/>
			))}
		</div>
	</section>
);
