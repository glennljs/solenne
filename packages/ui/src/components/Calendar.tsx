import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, type DayPickerProps } from "react-day-picker";
import "react-day-picker/style.css";
import { cx } from "../cx";

export type CalendarProps = DayPickerProps;

export function Calendar({ className, classNames, ...props }: CalendarProps) {
	return (
		<DayPicker
			showOutsideDays
			{...props}
			className={cx("su-calendar", className)}
			classNames={{
				months: "su-calendar-months",
				month: "su-calendar-month",
				month_caption: "su-calendar-month-caption",
				caption_label: "su-calendar-caption-label",
				nav: "su-calendar-nav",
				button_previous: "su-calendar-nav-button",
				button_next: "su-calendar-nav-button",
				month_grid: "su-calendar-grid",
				weekdays: "su-calendar-weekdays",
				weekday: "su-calendar-weekday",
				week: "su-calendar-week",
				day: "su-calendar-day",
				day_button: "su-calendar-day-button",
				today: "su-calendar-today",
				selected: "su-calendar-selected",
				outside: "su-calendar-outside",
				disabled: "su-calendar-disabled",
				hidden: "su-calendar-hidden",
				range_start: "su-calendar-range-start",
				range_middle: "su-calendar-range-middle",
				range_end: "su-calendar-range-end",
				...classNames,
			}}
			components={{
				Chevron: ({ orientation }) =>
					orientation === "left" ? (
						<ChevronLeft className="h-4 w-4" />
					) : (
						<ChevronRight className="h-4 w-4" />
					),
			}}
		/>
	);
}
