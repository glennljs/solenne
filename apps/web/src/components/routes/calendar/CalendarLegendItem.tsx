import { getCalendarItemDotClass } from "./calendarModel";
import type { CalendarItemType } from "./calendarTypes";

type CalendarLegendItemProps = {
	itemType: CalendarItemType;
	label: string;
};

export const CalendarLegendItem = ({
	itemType,
	label,
}: CalendarLegendItemProps) => (
	<li className="flex items-center gap-1.5">
		<span
			aria-hidden="true"
			className={`h-2.5 w-2.5 rounded-full ${getCalendarItemDotClass(itemType)}`}
		/>
		<span className="text-xs text-espresso-50">{label}</span>
	</li>
);
