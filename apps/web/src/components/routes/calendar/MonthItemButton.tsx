import {
	formatItemTime,
	getCalendarItemDotClass,
	getCalendarItemType,
} from "./calendarModel";
import type { CalendarItem, CalendarItemOpenHandler } from "./calendarTypes";

type MonthItemButtonProps = {
	item: CalendarItem;
	onOpenItem: CalendarItemOpenHandler;
};

export const MonthItemButton = ({ item, onOpenItem }: MonthItemButtonProps) => {
	const time = formatItemTime(item);
	const itemType = getCalendarItemType(item.type);

	return (
		<button
			type="button"
			aria-label={time ? `${item.title}, ${time}` : item.title}
			onClick={() => onOpenItem(item._id)}
			className={`${getCalendarItemDotClass(itemType)} block w-full cursor-pointer truncate rounded border-none px-1.5 py-0.5 text-left text-[10px] font-medium leading-tight text-white transition-opacity hover:opacity-90`}
		>
			{time ? <span className="opacity-75">{time} </span> : null}
			{item.title}
		</button>
	);
};
