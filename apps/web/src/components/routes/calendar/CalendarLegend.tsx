import { CalendarLegendItem } from "./CalendarLegendItem";
import {
	calendarLegendItemTypes,
	getCalendarItemTypeLabel,
} from "./calendarModel";

export const CalendarLegend = () => (
	<ul
		aria-label="Calendar item types"
		className="m-0 mb-4 flex list-none flex-wrap items-center gap-3 p-0"
	>
		{calendarLegendItemTypes.map((itemType) => (
			<CalendarLegendItem
				key={itemType}
				itemType={itemType}
				label={getCalendarItemTypeLabel(itemType)}
			/>
		))}
	</ul>
);
