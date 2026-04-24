import type { ViewMode } from "./calendarTypes";

type CalendarViewToggleProps = {
	view: ViewMode;
	onViewChange: (view: ViewMode) => void;
};

const viewOptions: Array<{ label: string; value: ViewMode }> = [
	{ label: "Month", value: "month" },
	{ label: "Week", value: "week" },
	{ label: "Day", value: "day" },
];

export const CalendarViewToggle = ({
	view,
	onViewChange,
}: CalendarViewToggleProps) => (
	<fieldset className="flex items-center gap-1 rounded-lg border-0 bg-oat-light p-1">
		<legend className="sr-only">Calendar view</legend>
		{viewOptions.map((option) => (
			<button
				type="button"
				key={option.value}
				aria-pressed={view === option.value}
				onClick={() => onViewChange(option.value)}
				className={`cursor-pointer rounded-md border-none px-3 py-1.5 text-xs font-medium transition-colors ${
					view === option.value
						? "bg-surface text-espresso shadow-sm"
						: "bg-transparent text-espresso-50 hover:text-espresso"
				}`}
			>
				{option.label}
			</button>
		))}
	</fieldset>
);
