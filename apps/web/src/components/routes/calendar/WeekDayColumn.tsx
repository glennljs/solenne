import {
	calendarWeekdayFullLabels,
	formatDateKey,
	isSameDay,
} from "./calendarModel";
import type {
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
};

export const WeekDayColumn = ({
	date,
	index,
	today,
	itemsByDate,
	onOpenItem,
}: WeekDayColumnProps) => {
	const dateKey = formatDateKey(date);
	const dayItems = itemsByDate.get(dateKey) ?? [];
	const isToday = isSameDay(date, today);

	return (
		<div className="border-r border-oat last:border-r-0">
			<div
				className={`border-b border-oat px-3 py-3 text-center ${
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
			</div>

			<div className="min-h-[300px] space-y-1.5 p-2">
				{dayItems.map((item) => (
					<WeekItemButton key={item._id} item={item} onOpenItem={onOpenItem} />
				))}
			</div>
		</div>
	);
};
