import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../../ui/button";

export type CalendarViewMode = "month" | "week";

interface CalendarHeaderProps {
	label: string;
	viewMode: CalendarViewMode;
	onViewModeChange: (mode: CalendarViewMode) => void;
	onPrev: () => void;
	onNext: () => void;
	onToday: () => void;
}

export function CalendarHeader({
	label,
	viewMode,
	onViewModeChange,
	onPrev,
	onNext,
	onToday,
}: CalendarHeaderProps) {
	return (
		<div className="flex items-center justify-between mb-5 gap-3">
			<h1 className="font-display font-bold text-xl tracking-[-0.02em] min-w-0 truncate">
				{label}
			</h1>
			<div className="flex items-center gap-1.5 flex-shrink-0">
				{/* View toggle */}
				<div className="hidden md:flex bg-[var(--muted)] rounded-lg p-0.5">
					<button
						type="button"
						onClick={() => onViewModeChange("month")}
						className={`px-2.5 py-1 rounded-md text-xs font-display font-semibold transition-all duration-150 ${
							viewMode === "month"
								? "bg-card text-[var(--solenne-text-primary)] shadow-sm"
								: "text-[var(--solenne-text-muted)] hover:text-[var(--solenne-text-secondary)]"
						}`}
					>
						Month
					</button>
					<button
						type="button"
						onClick={() => onViewModeChange("week")}
						className={`px-2.5 py-1 rounded-md text-xs font-display font-semibold transition-all duration-150 ${
							viewMode === "week"
								? "bg-card text-[var(--solenne-text-primary)] shadow-sm"
								: "text-[var(--solenne-text-muted)] hover:text-[var(--solenne-text-secondary)]"
						}`}
					>
						Week
					</button>
				</div>

				<Button variant="outline" size="sm" onClick={onToday}>
					Today
				</Button>
				<Button variant="ghost" size="icon-sm" onClick={onPrev}>
					<ChevronLeft className="h-4 w-4" />
				</Button>
				<Button variant="ghost" size="icon-sm" onClick={onNext}>
					<ChevronRight className="h-4 w-4" />
				</Button>
			</div>
		</div>
	);
}
