import {
	calendarWeekdayFullLabels,
	formatDateKey,
	isSameDay,
} from "./calendarModel";
import type {
	CalendarDayCreateHandler,
	CalendarItemOpenHandler,
	CalendarItemsByDate,
} from "./calendarTypes";
import { WeekItemButton } from "./WeekItemButton";

type DayCalendarProps = {
	dayDate: Date;
	today: Date;
	itemsByDate: CalendarItemsByDate;
	onOpenItem: CalendarItemOpenHandler;
	onCreateItem: CalendarDayCreateHandler;
};

export const DayCalendar = ({
	dayDate,
	today,
	itemsByDate,
	onOpenItem,
	onCreateItem,
}: DayCalendarProps) => {
	const dateKey = formatDateKey(dayDate);
	const dayItems = itemsByDate.get(dateKey) ?? [];
	const isToday = isSameDay(dayDate, today);
	const weekdayIndex = (dayDate.getDay() + 6) % 7;

	return (
		<section
			aria-label={`${dateKey} calendar day`}
			className="overflow-hidden rounded-xl border border-oat bg-surface"
		>
			<div
				className={`border-b border-oat px-4 py-3 ${
					isToday ? "bg-sage-light" : "bg-surface"
				}`}
			>
				<p className="m-0 text-xs uppercase tracking-wide text-espresso-50">
					{calendarWeekdayFullLabels[weekdayIndex]}
				</p>
				<p
					className={`m-0 font-display text-2xl font-medium ${
						isToday ? "text-sage" : "text-espresso"
					}`}
				>
					{dayDate.getDate()}
				</p>
			</div>

			<div className="flex min-h-[400px] flex-col space-y-1.5 p-3">
				{dayItems.length > 0 ? (
					<>
						{dayItems.map((item) => (
							<WeekItemButton
								key={item._id}
								item={item}
								date={dayDate}
								onOpenItem={onOpenItem}
							/>
						))}
						<button
							type="button"
							onClick={() => onCreateItem(dayDate)}
							aria-label={`Create item on ${dateKey}`}
							className="block min-h-40 flex-1 cursor-pointer border-none bg-transparent p-0"
						/>
					</>
				) : (
					<button
						type="button"
						onClick={() => onCreateItem(dayDate)}
						className="block min-h-40 flex-1 cursor-pointer border-none bg-transparent p-0 text-left text-xs text-espresso-50/70"
					>
						No items
					</button>
				)}
			</div>
		</section>
	);
};
