import { formatDateKey, isSameDay } from "./calendarModel";
import type {
	CalendarDayCreateHandler,
	CalendarDayZoomHandler,
	CalendarItem,
	CalendarItemOpenHandler,
} from "./calendarTypes";
import { MonthItemButton } from "./MonthItemButton";
import { MonthOverflowCount } from "./MonthOverflowCount";

type MonthDayCellProps = {
	date: Date;
	isOutsideMonth?: boolean;
	items: CalendarItem[];
	today: Date;
	onOpenItem: CalendarItemOpenHandler;
	onCreateItem: CalendarDayCreateHandler;
	onZoomToDay: CalendarDayZoomHandler;
};

export const MonthDayCell = ({
	date,
	isOutsideMonth = false,
	items,
	today,
	onOpenItem,
	onCreateItem,
	onZoomToDay,
}: MonthDayCellProps) => {
	const isToday = isSameDay(date, today);
	const dateKey = formatDateKey(date);
	const visibleItems = items.slice(0, 3);
	const overflowCount = items.length - visibleItems.length;
	const dayBackground = isToday
		? "bg-sage-light/30"
		: isOutsideMonth
			? "bg-oat-light/20"
			: "bg-surface";
	const dayButtonClass = isToday
		? "bg-sage text-white hover:bg-sage/90"
		: isOutsideMonth
			? "bg-transparent text-espresso-50/60 hover:bg-oat-light hover:text-espresso"
			: "bg-transparent text-espresso-50 hover:bg-oat-light hover:text-espresso";

	return (
		<div
			className={`flex min-h-[100px] flex-col border-b border-r border-oat p-1.5 transition-colors hover:bg-surface-hover ${
				dayBackground
			}`}
		>
			<button
				type="button"
				onClick={() => onZoomToDay(date)}
				aria-label={`View ${dateKey} in day view`}
				aria-current={isToday ? "date" : undefined}
				className={`mb-1 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-none text-xs font-medium transition-colors ${
					dayButtonClass
				}`}
			>
				<time dateTime={dateKey}>{date.getDate()}</time>
			</button>

			<div className="space-y-0.5">
				{visibleItems.map((item) => (
					<MonthItemButton
						key={item._id}
						item={item}
						date={date}
						onOpenItem={onOpenItem}
					/>
				))}
				{overflowCount > 0 ? (
					<MonthOverflowCount
						count={overflowCount}
						onClick={() => onZoomToDay(date)}
					/>
				) : null}
			</div>
			<button
				type="button"
				onClick={() => onCreateItem(date)}
				aria-label={`Create item on ${dateKey}`}
				className="mt-0.5 block min-h-8 flex-1 cursor-pointer border-none bg-transparent p-0"
			/>
		</div>
	);
};
