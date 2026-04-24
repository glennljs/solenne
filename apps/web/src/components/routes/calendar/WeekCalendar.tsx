import { formatDateKey, getWeekDays, getWeekLabel } from "./calendarModel";
import type {
	CalendarDayCreateHandler,
	CalendarDayZoomHandler,
	CalendarItemOpenHandler,
	CalendarItemsByDate,
} from "./calendarTypes";
import { WeekDayAgendaRow } from "./WeekDayAgendaRow";
import { WeekDayColumn } from "./WeekDayColumn";

type WeekCalendarProps = {
	weekDate: Date;
	today: Date;
	itemsByDate: CalendarItemsByDate;
	onOpenItem: CalendarItemOpenHandler;
	onCreateItem: CalendarDayCreateHandler;
	onZoomToDay: CalendarDayZoomHandler;
};

export const WeekCalendar = ({
	weekDate,
	today,
	itemsByDate,
	onOpenItem,
	onCreateItem,
	onZoomToDay,
}: WeekCalendarProps) => {
	const days = getWeekDays(weekDate);

	return (
		<section
			aria-label={`${getWeekLabel(weekDate)} calendar week`}
			className="overflow-hidden rounded-xl border border-oat bg-surface"
		>
			<div className="divide-y divide-oat md:hidden">
				{days.map((date, index) => (
					<WeekDayAgendaRow
						key={formatDateKey(date)}
						date={date}
						index={index}
						today={today}
						itemsByDate={itemsByDate}
						onOpenItem={onOpenItem}
						onCreateItem={onCreateItem}
						onZoomToDay={onZoomToDay}
					/>
				))}
			</div>
			<div className="hidden md:grid md:grid-cols-7">
				{days.map((date, index) => (
					<WeekDayColumn
						key={formatDateKey(date)}
						date={date}
						index={index}
						today={today}
						itemsByDate={itemsByDate}
						onOpenItem={onOpenItem}
						onCreateItem={onCreateItem}
						onZoomToDay={onZoomToDay}
					/>
				))}
			</div>
		</section>
	);
};
