import { TYPE_CONFIG } from "../../../lib/itemTypeConfig";
import { getWeekDays, isSameDay, formatDateKey } from "./calendarUtils";
import type { CalendarItem } from "./CalendarView";

const DAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface WeekGridProps {
	currentDate: Date;
	selectedDate: Date;
	onSelectDate: (date: Date) => void;
	itemsByDate: Map<string, CalendarItem[]>;
}

export function WeekGrid({
	currentDate,
	selectedDate,
	onSelectDate,
	itemsByDate,
}: WeekGridProps) {
	const today = new Date();
	const days = getWeekDays(currentDate);

	return (
		<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] shadow-[var(--solenne-card-shadow)] overflow-hidden">
			{/* Day-of-week headers with dates */}
			<div className="grid grid-cols-7 border-b border-[var(--border)]">
				{days.map((day, i) => {
					const isToday = isSameDay(day, today);
					const isSelected = isSameDay(day, selectedDate);
					return (
						<button
							key={day.toISOString()}
							type="button"
							onClick={() => onSelectDate(day)}
							className={`py-2 flex flex-col items-center gap-0.5 transition-colors duration-100 hover:bg-[var(--muted)]/50 ${
								isSelected ? "bg-[var(--solenne-accent-soft)]" : ""
							}`}
						>
							<span className="font-mono text-[10px] font-semibold text-[var(--solenne-text-muted)] uppercase tracking-wider">
								{DAY_HEADERS[i]}
							</span>
							<span
								className={`inline-flex items-center justify-center w-7 h-7 text-sm font-semibold rounded-full ${
									isToday
										? "bg-[var(--solenne-accent)] text-white"
										: "text-[var(--solenne-text-primary)]"
								}`}
							>
								{day.getDate()}
							</span>
						</button>
					);
				})}
			</div>

			{/* Item rows for each day */}
			<div className="grid grid-cols-7 min-h-[12rem]">
				{days.map((day) => {
					const isSelected = isSameDay(day, selectedDate);
					const dateKey = formatDateKey(day);
					const dayItems = itemsByDate.get(dateKey) ?? [];

					return (
						<button
							key={day.toISOString()}
							type="button"
							onClick={() => onSelectDate(day)}
							className={`p-1.5 text-left border-r border-[var(--border)] transition-colors duration-100 hover:bg-[var(--muted)]/50 ${
								isSelected ? "bg-[var(--solenne-accent-soft)]" : ""
							}`}
						>
							<div className="flex flex-col gap-0.5">
								{dayItems.map((item) => {
									const config = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.other;
									return (
										<div
											key={item._id}
											className="flex items-center gap-1 pl-1 rounded-[3px] overflow-hidden text-left"
											style={{
												borderLeft: `2.5px solid ${config.borderColor}`,
											}}
										>
											<span className="text-[11px] leading-tight truncate text-[var(--solenne-text-secondary)]">
												{item.title}
											</span>
										</div>
									);
								})}
							</div>
						</button>
					);
				})}
			</div>
		</div>
	);
}
