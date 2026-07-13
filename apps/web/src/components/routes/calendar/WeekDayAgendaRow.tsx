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

type WeekDayAgendaRowProps = {
	date: Date;
	index: number;
	today: Date;
	itemsByDate: CalendarItemsByDate;
	onOpenItem: CalendarItemOpenHandler;
	onCreateItem: CalendarDayCreateHandler;
	onZoomToDay: CalendarDayZoomHandler;
};

export const WeekDayAgendaRow = ({
	date,
	index,
	today,
	itemsByDate,
	onOpenItem,
	onCreateItem,
	onZoomToDay,
}: WeekDayAgendaRowProps) => {
	const dateKey = formatDateKey(date);
	const dayItems = itemsByDate.get(dateKey) ?? [];
	const isToday = isSameDay(date, today);

	return (
		<div className={isToday ? "bg-sage-light" : "bg-surface"}>
			<button
				type="button"
				onClick={() => onZoomToDay(date)}
				aria-label={`View ${dateKey} in day view`}
				className="flex w-full cursor-pointer items-baseline gap-2 border-none bg-transparent px-3 pt-3 pb-1 text-left transition-colors hover:bg-oat-light/50"
			>
				<p
					className={`m-0 font-display text-lg font-medium ${
						isToday ? "text-sage" : "text-espresso"
					}`}
				>
					{date.getDate()}
				</p>
				<p className="m-0 text-xs uppercase tracking-wide text-espresso-50">
					{calendarWeekdayFullLabels[index]}
				</p>
			</button>
			<div className="px-3 pb-3">
				{dayItems.length > 0 ? (
					<div className="space-y-1.5">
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
							className="block min-h-8 w-full cursor-pointer border-none bg-transparent p-0"
						/>
					</div>
				) : (
					<button
						type="button"
						onClick={() => onCreateItem(date)}
						className="block w-full cursor-pointer border-none bg-transparent p-0 text-left text-xs text-espresso-50/70"
					>
						No items
					</button>
				)}
			</div>
		</div>
	);
};
