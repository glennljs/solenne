import * as React from "react";
import { cx } from "../cx";

export interface TimeFieldProps {
	/** Hour in 24h format (0-23), or null when no time is set. */
	hours: number | null;
	/** Minute (0-59), or null when no time is set. */
	minutes: number | null;
	onChange: (hours: number, minutes: number) => void;
	defaultHour?: number;
	defaultMinute?: number;
	className?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

const to12h = (h24: number) => {
	const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
	const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
	return { h12, period };
};

const from12h = (h12: number, period: "AM" | "PM") => {
	const clamped = Math.max(1, Math.min(12, h12));
	if (period === "AM") return clamped === 12 ? 0 : clamped;
	return clamped === 12 ? 12 : clamped + 12;
};

export function TimeField({
	hours,
	minutes,
	onChange,
	defaultHour = 9,
	defaultMinute = 0,
	className,
}: TimeFieldProps) {
	const active = hours !== null && minutes !== null;
	const effectiveHours = hours ?? defaultHour;
	const effectiveMinutes = minutes ?? defaultMinute;
	const { h12, period } = to12h(effectiveHours);

	const [hourText, setHourText] = React.useState(active ? pad(h12) : "");
	const [minuteText, setMinuteText] = React.useState(
		active ? pad(effectiveMinutes) : "",
	);
	const hourInputRef = React.useRef<HTMLInputElement>(null);
	const minuteInputRef = React.useRef<HTMLInputElement>(null);

	React.useEffect(() => {
		if (document.activeElement !== hourInputRef.current) {
			setHourText(active ? pad(h12) : "");
		}
		if (document.activeElement !== minuteInputRef.current) {
			setMinuteText(active ? pad(effectiveMinutes) : "");
		}
	}, [active, h12, effectiveMinutes]);

	const commit = (nextH12: number, nextMinutes: number, nextPeriod: "AM" | "PM") => {
		onChange(from12h(nextH12, nextPeriod), nextMinutes);
	};

	const handleHourChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const raw = event.target.value.replace(/\D/g, "").slice(0, 2);
		setHourText(raw);
		if (raw === "") return;
		const parsed = Number.parseInt(raw, 10);
		if (Number.isNaN(parsed)) return;
		const clamped = Math.max(1, Math.min(12, parsed));
		commit(clamped, effectiveMinutes, period);
	};

	const handleHourBlur = () => {
		if (hourText === "") {
			setHourText(pad(h12));
			return;
		}
		const parsed = Number.parseInt(hourText, 10);
		const clamped = Math.max(1, Math.min(12, Number.isNaN(parsed) ? h12 : parsed));
		setHourText(pad(clamped));
		commit(clamped, effectiveMinutes, period);
	};

	const handleMinuteChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const raw = event.target.value.replace(/\D/g, "").slice(0, 2);
		setMinuteText(raw);
		if (raw === "") return;
		const parsed = Number.parseInt(raw, 10);
		if (Number.isNaN(parsed)) return;
		const clamped = Math.max(0, Math.min(59, parsed));
		commit(h12, clamped, period);
	};

	const handleMinuteBlur = () => {
		if (minuteText === "") {
			setMinuteText(pad(effectiveMinutes));
			return;
		}
		const parsed = Number.parseInt(minuteText, 10);
		const clamped = Math.max(
			0,
			Math.min(59, Number.isNaN(parsed) ? effectiveMinutes : parsed),
		);
		setMinuteText(pad(clamped));
		commit(h12, clamped, period);
	};

	const setPeriod = (next: "AM" | "PM") => {
		commit(h12, effectiveMinutes, next);
	};

	return (
		<div className={cx("su-time-field", className)}>
			<div className="su-time-field-segments">
				<input
					ref={hourInputRef}
					type="text"
					inputMode="numeric"
					aria-label="Hour"
					value={hourText}
					onChange={handleHourChange}
					onBlur={handleHourBlur}
					onFocus={(event) => event.target.select()}
					className="su-time-field-input"
					placeholder="--"
					maxLength={2}
				/>
				<span className="su-time-field-colon">:</span>
				<input
					ref={minuteInputRef}
					type="text"
					inputMode="numeric"
					aria-label="Minute"
					value={minuteText}
					onChange={handleMinuteChange}
					onBlur={handleMinuteBlur}
					onFocus={(event) => event.target.select()}
					className="su-time-field-input"
					placeholder="--"
					maxLength={2}
				/>
			</div>
			<div className="su-time-field-ampm" role="radiogroup" aria-label="AM or PM">
				<button
					type="button"
					role="radio"
					aria-checked={period === "AM"}
					data-active={period === "AM"}
					onClick={() => setPeriod("AM")}
					className="su-time-field-ampm-option"
				>
					AM
				</button>
				<button
					type="button"
					role="radio"
					aria-checked={period === "PM"}
					data-active={period === "PM"}
					onClick={() => setPeriod("PM")}
					className="su-time-field-ampm-option"
				>
					PM
				</button>
			</div>
		</div>
	);
}
