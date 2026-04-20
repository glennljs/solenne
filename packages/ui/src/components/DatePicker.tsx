import { Calendar as CalendarIcon, Clock, X } from "lucide-react";
import * as React from "react";
import { cx } from "../cx";
import { Calendar } from "./Calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./Popover";
import { TimeField } from "./TimeField";

export interface DatePickerProps {
	value: number | undefined;
	onChange: (value: number | undefined) => void;
	mode?: "date" | "datetime";
	placeholder?: string;
	disabled?: boolean;
	id?: string;
	className?: string;
	/** Default hour (0-23) used when a date is picked without an existing time. */
	defaultHour?: number;
	/** Default minute (0-59) used when a date is picked without an existing time. */
	defaultMinute?: number;
}

const formatDisplay = (timestamp: number, mode: "date" | "datetime") => {
	const date = new Date(timestamp);
	const datePart = date.toLocaleDateString(undefined, {
		weekday: "short",
		month: "short",
		day: "numeric",
		year: "numeric",
	});
	if (mode === "date") return datePart;
	const timePart = date.toLocaleTimeString(undefined, {
		hour: "numeric",
		minute: "2-digit",
	});
	return `${datePart} · ${timePart}`;
};

export function DatePicker({
	value,
	onChange,
	mode = "date",
	placeholder = "Select date",
	disabled = false,
	id,
	className,
	defaultHour = 9,
	defaultMinute = 0,
}: DatePickerProps) {
	const [open, setOpen] = React.useState(false);

	const selectedDate = value !== undefined ? new Date(value) : undefined;

	const handleDaySelect = (day: Date | undefined) => {
		if (!day) {
			onChange(undefined);
			return;
		}
		const next = new Date(day);
		if (mode === "datetime") {
			if (value !== undefined) {
				const prev = new Date(value);
				next.setHours(prev.getHours(), prev.getMinutes(), 0, 0);
			} else {
				next.setHours(defaultHour, defaultMinute, 0, 0);
			}
		} else {
			next.setHours(0, 0, 0, 0);
		}
		onChange(next.getTime());
		if (mode === "date") setOpen(false);
	};

	const handleTimeChange = (hours: number, minutes: number) => {
		const base = value !== undefined ? new Date(value) : new Date();
		if (value === undefined) base.setSeconds(0, 0);
		base.setHours(hours, minutes, 0, 0);
		onChange(base.getTime());
	};

	const handleClear = (event: React.MouseEvent) => {
		event.stopPropagation();
		onChange(undefined);
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<button
					type="button"
					id={id}
					disabled={disabled}
					className={cx(
						"su-date-picker-trigger",
						!value && "su-date-picker-trigger-placeholder",
						className,
					)}
					data-state={open ? "open" : "closed"}
				>
					<CalendarIcon className="su-date-picker-icon" aria-hidden />
					<span className="su-date-picker-value">
						{value !== undefined ? formatDisplay(value, mode) : placeholder}
					</span>
					{value !== undefined && !disabled && (
						<span
							role="button"
							tabIndex={0}
							aria-label="Clear date"
							onClick={handleClear}
							onKeyDown={(event) => {
								if (event.key === "Enter" || event.key === " ") {
									event.preventDefault();
									handleClear(event as unknown as React.MouseEvent);
								}
							}}
							className="su-date-picker-clear"
						>
							<X className="h-3.5 w-3.5" />
						</span>
					)}
				</button>
			</PopoverTrigger>
			<PopoverContent className="su-date-picker-content">
				<Calendar
					mode="single"
					selected={selectedDate}
					onSelect={handleDaySelect}
					defaultMonth={selectedDate}
				/>
				{mode === "datetime" && (
					<div className="su-date-picker-time">
						<span className="su-date-picker-time-label">
							<Clock className="h-3 w-3" aria-hidden />
							Time
						</span>
						<TimeField
							hours={value !== undefined ? new Date(value).getHours() : null}
							minutes={value !== undefined ? new Date(value).getMinutes() : null}
							onChange={handleTimeChange}
							defaultHour={defaultHour}
							defaultMinute={defaultMinute}
						/>
					</div>
				)}
			</PopoverContent>
		</Popover>
	);
}
