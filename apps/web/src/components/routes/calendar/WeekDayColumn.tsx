import {
	calendarWeekdayFullLabels,
	formatDateKey,
	isSameDay,
} from "./calendarModel";
import type {
	CalendarDayCreateHandler,
	CalendarDayZoomHandler,
	CalendarItemOpenHandler,
	CalendarItemsByDate,
} from "./calendarTypes";
import { WeekItemButton } from "./WeekItemButton";

type WeekDayColumnProps = {
	date: Date;
	index: number;
	today: Date;
	itemsByDate: CalendarItemsByDate;
	onOpenItem: CalendarItemOpenHandler;
	onCreateItem: CalendarDayCreateHandler;
	onZoomToDay: CalendarDayZoomHandler;
};

export const WeekDayColumn = ({
	date,
	index,
	today,
	itemsByDate,
	onOpenItem,
	onCreateItem,
	onZoomToDay,
}: WeekDayColumnProps) => {
	const dateKey = formatDateKey(date);
	const dayItems = itemsByDate.get(dateKey) ?? [];
	const isToday = isSameDay(date, today);

	return (
		<div className="border-r border-oat last:border-r-0">
			<button
				type="button"
				onClick={() => onZoomToDay(date)}
				aria-label={`View ${dateKey} in day view`}
				className={`block w-full cursor-pointer border-0 border-b border-solid border-oat px-3 py-3 text-center transition-colors hover:bg-oat-light ${
					isToday ? "bg-sage-light" : "bg-surface"
				}`}
			>
				<p className="m-0 truncate text-xs text-espresso-50">
					{calendarWeekdayFullLabels[index]}
				</p>
				<p
					className={`m-0 font-display text-lg font-medium ${
						isToday ? "text-sage" : "text-espresso"
					}`}
				>
					{date.getDate()}
				</p>
			</button>

			<div className="flex min-h-[300px] flex-col space-y-1.5 p-2">
				{dayItems.map((item) => (
					<WeekItemButton
						key={item._id}
						item={item}
						date={date}
						onOpenItem={onOpenItem}
					/>
				))}
				<button
					type="button"
					onClick={() => onCreateItem(date)}
					aria-label={`Create item on ${dateKey}`}
					className="block min-h-32 flex-1 cursor-pointer border-none bg-transparent p-0"
				/>
			</div>
		</div>
	);
};
