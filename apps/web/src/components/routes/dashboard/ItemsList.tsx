import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQuery } from "convex/react";

interface ItemsListProps {
	householdId: Id<"households">;
}

const TYPE_CONFIG: Record<
	string,
	{ label: string; color: string; softColor: string; borderColor: string }
> = {
	task: {
		label: "TASK",
		color: "var(--solenne-text-muted)",
		softColor: "rgba(138,138,138,0.08)",
		borderColor: "var(--solenne-text-muted)",
	},
	event: {
		label: "EVENT",
		color: "var(--solenne-blue)",
		softColor: "var(--solenne-blue-soft)",
		borderColor: "var(--solenne-blue)",
	},
	deadline: {
		label: "DEADLINE",
		color: "var(--solenne-amber)",
		softColor: "var(--solenne-amber-soft)",
		borderColor: "var(--solenne-amber)",
	},
	payment: {
		label: "PAYMENT",
		color: "var(--solenne-accent)",
		softColor: "var(--solenne-accent-soft)",
		borderColor: "var(--solenne-accent)",
	},
	form: {
		label: "FORM",
		color: "var(--solenne-violet)",
		softColor: "var(--solenne-violet-soft)",
		borderColor: "var(--solenne-violet)",
	},
	pickup: {
		label: "PICKUP",
		color: "var(--solenne-green)",
		softColor: "var(--solenne-green-soft)",
		borderColor: "var(--solenne-green)",
	},
	bring: {
		label: "BRING",
		color: "var(--solenne-green)",
		softColor: "var(--solenne-green-soft)",
		borderColor: "var(--solenne-green)",
	},
	other: {
		label: "OTHER",
		color: "var(--solenne-text-muted)",
		softColor: "rgba(138,138,138,0.08)",
		borderColor: "var(--solenne-text-muted)",
	},
};

function formatDueDate(dueAt: number): string {
	return new Date(dueAt).toLocaleDateString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
	});
}

export function ItemsList({ householdId }: ItemsListProps) {
	const items = useQuery(api.items.listByHousehold, { householdId });

	if (items === undefined) return null;

	return (
		<section>
			<div className="flex justify-between items-center mb-3.5 mt-1.5">
				<h2 className="font-display font-bold text-base tracking-[-0.01em]">
					Upcoming
				</h2>
				{items.length > 0 && (
					<span className="font-mono text-[11px] text-[var(--solenne-text-muted)] bg-[var(--muted)] px-2.5 py-0.5 rounded-[10px]">
						{items.length}
					</span>
				)}
			</div>

			{items.length === 0 ? (
				<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] p-6 text-center shadow-[var(--solenne-card-shadow)]">
					<p className="text-sm text-[var(--solenne-text-muted)]">
						No items yet. Connect an email source to start extracting tasks and
						events.
					</p>
				</div>
			) : (
				<div className="grid grid-cols-1 md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-3">
					{items.map((item) => {
						const config = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.other;
						return (
							<div
								key={item._id}
								className="bg-card border border-[var(--border)] rounded-[var(--radius)] p-4 md:px-[18px] shadow-[var(--solenne-card-shadow)] cursor-pointer relative overflow-hidden transition-all duration-150 hover:shadow-[var(--solenne-card-shadow-hover)] hover:border-[var(--solenne-text-faint)] hover:-translate-y-px active:scale-[0.985]"
							>
								{/* Left color bar */}
								<div
									className="absolute left-0 top-0 bottom-0 w-[3.5px] rounded-l-[var(--radius)]"
									style={{ background: config.borderColor }}
								/>

								{/* Card top: title + badge */}
								<div className="flex justify-between gap-2.5 mb-2">
									<span className="font-display font-semibold text-[15px] tracking-[-0.01em] text-[var(--solenne-text-primary)] leading-[1.3] flex-1">
										{item.title}
									</span>
									<span
										className="font-display font-bold text-[10px] uppercase tracking-[0.06em] px-2 py-0.5 rounded-md whitespace-nowrap flex-shrink-0 self-start"
										style={{
											background: config.softColor,
											color: config.color,
										}}
									>
										{config.label}
									</span>
								</div>

								{/* Meta row */}
								<div className="flex items-center gap-2.5 flex-wrap mt-0.5">
									{item.dueAt !== undefined && (
										<span className="font-mono text-[11px] text-[var(--solenne-text-muted)]">
											{formatDueDate(item.dueAt)}
										</span>
									)}
								</div>

								{/* Summary if available */}
								{item.summary && (
									<div className="text-xs text-[var(--solenne-text-secondary)] mt-2 py-1.5 px-2.5 bg-[var(--background)] rounded-[var(--radius-sm)] leading-[1.4]">
										{item.summary}
									</div>
								)}
							</div>
						);
					})}
				</div>
			)}
		</section>
	);
}
