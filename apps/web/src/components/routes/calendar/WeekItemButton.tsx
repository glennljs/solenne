import { useKidTags } from "@/lib/kidTags";
import {
	formatItemTime,
	getCalendarItemBadgeClass,
	getCalendarItemColor,
	getCalendarItemType,
	getCalendarItemTypeLabel,
} from "./calendarModel";
import type { CalendarItem, CalendarItemOpenHandler } from "./calendarTypes";

type WeekItemButtonProps = {
	item: CalendarItem;
	date: Date;
	onOpenItem: CalendarItemOpenHandler;
};

export const WeekItemButton = ({
	item,
	date,
	onOpenItem,
}: WeekItemButtonProps) => {
	const { kidById, multiKid } = useKidTags();
	const time = formatItemTime(item, date);
	const itemType = getCalendarItemType(item.type);
	// Kid color wins over the type color in multi-kid households.
	const kid = multiKid && item.kidId ? kidById.get(item.kidId) : undefined;
	const typeColor = kid?.colorHex ?? getCalendarItemColor(itemType);

	return (
		<button
			type="button"
			onClick={() => onOpenItem(item._id)}
			className="block w-full cursor-pointer rounded-lg border-y-0 border-r-0 border-l-[3px] bg-transparent p-2 text-left transition-shadow hover:shadow-sm"
			style={{
				borderLeftColor: typeColor,
				backgroundColor: `color-mix(in srgb, ${typeColor} 8%, white)`,
			}}
		>
			<p className="m-0 truncate text-xs font-medium text-espresso">
				{item.title}
			</p>
			{time ? (
				<p className="m-0 mt-0.5 text-[10px] text-espresso-50">{time}</p>
			) : null}
			<span
				className={`mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[9px] font-medium ${getCalendarItemBadgeClass(itemType)}`}
			>
				{getCalendarItemTypeLabel(itemType)}
			</span>
		</button>
	);
};
