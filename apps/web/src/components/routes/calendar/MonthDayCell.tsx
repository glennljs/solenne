import { formatDateKey, isSameDay } from "./calendarModel";
import type { CalendarItem, CalendarItemOpenHandler } from "./calendarTypes";
import { MonthItemButton } from "./MonthItemButton";
import { MonthOverflowCount } from "./MonthOverflowCount";

type MonthDayCellProps = {
	date: Date;
	items: CalendarItem[];
	today: Date;
	onOpenItem: CalendarItemOpenHandler;
};

export const MonthDayCell = ({
	date,
	items,
	today,
	onOpenItem,
}: MonthDayCellProps) => {
	const isToday = isSameDay(date, today);
	const dateKey = formatDateKey(date);
	const visibleItems = items.slice(0, 3);
	const overflowCount = items.length - visibleItems.length;

	return (
		<div
			className={`min-h-[100px] border-b border-r border-oat p-1.5 transition-colors hover:bg-surface-hover ${
				isToday ? "bg-sage-light/30" : "bg-surface"
			}`}
		>
			<time
				dateTime={dateKey}
				aria-current={isToday ? "date" : undefined}
				className={`mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
					isToday ? "bg-sage text-white" : "text-espresso-50"
				}`}
			>
				{date.getDate()}
			</time>

			<div className="space-y-0.5">
				{visibleItems.map((item) => (
					<MonthItemButton key={item._id} item={item} onOpenItem={onOpenItem} />
				))}
				{overflowCount > 0 ? (
					<MonthOverflowCount count={overflowCount} />
				) : null}
			</div>
		</div>
	);
};
