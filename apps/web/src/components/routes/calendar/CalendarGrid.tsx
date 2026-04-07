import { TYPE_CONFIG } from "../../../lib/itemTypeConfig";
import { getCalendarDays, isSameDay, formatDateKey } from "./calendarUtils";
import type { CalendarItem } from "./CalendarView";

const DAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_VISIBLE_ITEMS = 2;

interface CalendarGridProps {
	currentMonth: Date;
	selectedDate: Date;
	onSelectDate: (date: Date) => void;
	itemsByDate: Map<string, CalendarItem[]>;
}

export function CalendarGrid({
	currentMonth,
	selectedDate,
	onSelectDate,
	itemsByDate,
}: CalendarGridProps) {
	const today = new Date();
	const days = getCalendarDays(
		currentMonth.getFullYear(),
		currentMonth.getMonth(),
	);

	return (
		<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] shadow-[var(--solenne-card-shadow)] overflow-hidden">
			{/* Day-of-week headers */}
			<div className="grid grid-cols-7 border-b border-[var(--border)]">
				{DAY_HEADERS.map((day) => (
					<div
						key={day}
						className="py-2 text-center font-mono text-[11px] font-semibold text-[var(--solenne-text-muted)] uppercase tracking-wider"
					>
						<span className="hidden md:inline">{day}</span>
						<span className="md:hidden">{day[0]}</span>
					</div>
				))}
			</div>

			{/* Day cells */}
			<div className="grid grid-cols-7">
				{days.map((day) => {
					const isCurrentMonth = day.getMonth() === currentMonth.getMonth();
					const isToday = isSameDay(day, today);
					const isSelected = isSameDay(day, selectedDate);
					const dateKey = formatDateKey(day);
					const dayItems = itemsByDate.get(dateKey) ?? [];
					const overflow = dayItems.length - MAX_VISIBLE_ITEMS;

					return (
						<button
							key={day.toISOString()}
							type="button"
							onClick={() => onSelectDate(day)}
							className={`relative min-h-[2.75rem] md:min-h-[5.5rem] p-1 md:p-1.5 text-left border-b border-r border-[var(--border)] transition-colors duration-100 hover:bg-[var(--muted)]/50 ${
								!isCurrentMonth ? "opacity-35" : ""
							} ${isSelected ? "bg-[var(--solenne-accent-soft)]" : ""}`}
						>
							{/* Day number */}
							<span
								className={`inline-flex items-center justify-center w-6 h-6 text-xs font-semibold rounded-full ${
									isToday
										? "bg-[var(--solenne-accent)] text-white"
										: "text-[var(--solenne-text-primary)]"
								}`}
							>
								{day.getDate()}
							</span>

							{/* Desktop: item titles */}
							<div className="hidden md:flex flex-col gap-0.5 mt-0.5">
								{dayItems.slice(0, MAX_VISIBLE_ITEMS).map((item) => {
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
								{overflow > 0 && (
									<span className="text-[10px] text-[var(--solenne-text-muted)] pl-1">
										+{overflow} more
									</span>
								)}
							</div>

							{/* Mobile: colored dots */}
							{dayItems.length > 0 && (
								<div className="flex md:hidden gap-0.5 mt-0.5 justify-center flex-wrap">
									{dayItems.slice(0, 4).map((item) => {
										const config = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.other;
										return (
											<span
												key={item._id}
												className="w-1.5 h-1.5 rounded-full"
												style={{ background: config.borderColor }}
											/>
										);
									})}
								</div>
							)}
						</button>
					);
				})}
			</div>
		</div>
	);
}
