import { Button } from "@/components/ui/button";
import { formatItemDateLabel } from "../../../lib/itemDates";
import { TYPE_CONFIG } from "../../../lib/itemTypeConfig";
import type { CalendarItem } from "./CalendarView";

interface DayDetailProps {
	date: Date;
	items: CalendarItem[];
	onOpenItem: (itemId: CalendarItem["_id"]) => void;
	onCreateItem: () => void;
}

function formatDetailDate(date: Date): string {
	return date.toLocaleDateString("en-US", {
		weekday: "long",
		month: "long",
		day: "numeric",
		year: "numeric",
	});
}

export function DayDetail({
	date,
	items,
	onOpenItem,
	onCreateItem,
}: DayDetailProps) {
	return (
		<section className="mt-5">
			<div className="flex justify-between items-center mb-3">
				<h2 className="font-display font-bold text-base tracking-[-0.01em]">
					{formatDetailDate(date)}
				</h2>
				<div className="flex items-center gap-2">
					<span className="font-mono text-[11px] text-[var(--solenne-text-muted)] bg-[var(--muted)] px-2.5 py-0.5 rounded-[10px]">
						{items.length}
					</span>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={onCreateItem}
					>
						Create item
					</Button>
				</div>
			</div>

			{items.length === 0 ? (
				<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] p-6 text-center shadow-[var(--solenne-card-shadow)]">
					<p className="text-sm text-[var(--solenne-text-muted)]">
						No items on this day.
					</p>
				</div>
			) : (
				<div className="grid grid-cols-1 md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-3">
					{items.map((item) => {
						const config = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.other;
						const isFyi = item.actionability === "fyi";
						return (
							<button
								key={item._id}
								type="button"
								onClick={() => onOpenItem(item._id)}
								className="bg-card border border-[var(--border)] rounded-[var(--radius)] p-4 md:px-[18px] shadow-[var(--solenne-card-shadow)] relative overflow-hidden transition-all duration-150 hover:shadow-[var(--solenne-card-shadow-hover)] hover:border-[var(--solenne-text-faint)] hover:-translate-y-px"
								style={{
									background: isFyi
										? "color-mix(in srgb, var(--card) 88%, var(--muted) 12%)"
										: undefined,
								}}
							>
								<div
									className="absolute left-0 top-0 bottom-0 w-[3.5px] rounded-l-[var(--radius)]"
									style={{ background: config.borderColor }}
								/>

								<div className="flex justify-between gap-2.5 mb-2">
									<span className="font-display font-semibold text-[15px] tracking-[-0.01em] text-[var(--solenne-text-primary)] leading-[1.3] flex-1">
										{item.title}
									</span>
									<div className="flex gap-1.5 flex-shrink-0 self-start">
										{isFyi && (
											<span className="font-display font-bold text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded-md whitespace-nowrap bg-[var(--solenne-blue-soft)] text-[var(--solenne-blue)]">
												FYI
											</span>
										)}
										<span
											className="font-display font-bold text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded-md whitespace-nowrap"
											style={{
												background: config.softColor,
												color: config.color,
											}}
										>
											{config.label}
										</span>
									</div>
								</div>

								<div className="flex items-center gap-2.5 flex-wrap mt-0.5">
									{formatItemDateLabel(item) && (
										<span className="font-mono text-[11px] text-[var(--solenne-text-muted)]">
											{formatItemDateLabel(item)}
										</span>
									)}
									{item.location && (
										<span className="font-mono text-[11px] text-[var(--solenne-text-muted)]">
											📍 {item.location}
										</span>
									)}
								</div>

								{item.summary && (
									<div className="text-xs text-[var(--solenne-text-secondary)] mt-2 py-1.5 px-2.5 bg-[var(--background)] rounded-[var(--radius-sm)] leading-[1.4]">
										{item.summary}
									</div>
								)}
							</button>
						);
					})}
				</div>
			)}
		</section>
	);
}
