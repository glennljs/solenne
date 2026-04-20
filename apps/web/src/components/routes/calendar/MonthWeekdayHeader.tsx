import { calendarWeekdayLabels } from "./calendarModel";

export const MonthWeekdayHeader = () => (
	<div className="grid grid-cols-7 border-b border-oat">
		{calendarWeekdayLabels.map((day) => (
			<div
				key={day}
				className="px-2 py-2.5 text-center text-xs font-medium text-espresso-50"
			>
				{day}
			</div>
		))}
	</div>
);
