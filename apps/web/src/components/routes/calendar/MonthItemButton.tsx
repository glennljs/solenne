import { useKidTags } from "@/lib/kidTags";
import {
	formatItemTime,
	getCalendarItemDotClass,
	getCalendarItemType,
} from "./calendarModel";
import type { CalendarItem, CalendarItemOpenHandler } from "./calendarTypes";

type MonthItemButtonProps = {
	item: CalendarItem;
	date: Date;
	onOpenItem: CalendarItemOpenHandler;
};

export const MonthItemButton = ({
	item,
	date,
	onOpenItem,
}: MonthItemButtonProps) => {
	const { kidById, multiKid } = useKidTags();
	const time = formatItemTime(item, date);
	const itemType = getCalendarItemType(item.type);
	// Kid color wins over the type color in multi-kid households (single-kid
	// households skip per-kid coloring — it carries no disambiguation value).
	const kid = multiKid && item.kidId ? kidById.get(item.kidId) : undefined;

	return (
		<button
			type="button"
			aria-label={time ? `${item.title}, ${time}` : item.title}
			onClick={() => onOpenItem(item._id)}
			className={`${getCalendarItemDotClass(itemType)} block w-full cursor-pointer truncate rounded border-none px-1.5 py-0.5 text-left text-[10px] font-medium leading-tight text-white transition-opacity hover:opacity-90`}
			style={kid ? { backgroundColor: kid.colorHex } : undefined}
		>
			{time ? <span className="opacity-75">{time} </span> : null}
			{item.title}
		</button>
	);
};
