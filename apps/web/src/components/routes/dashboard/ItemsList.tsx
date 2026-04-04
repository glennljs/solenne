import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { formatDueDate, TYPE_CONFIG } from "../../../lib/itemTypeConfig";

interface ItemsListProps {
	householdId: Id<"households">;
}

interface DashboardItemData {
	_id: Id<"items">;
	actionability: "action" | "fyi";
	type: string;
	title: string;
	summary?: string;
	dueAt?: number;
}

function splitItems(items: DashboardItemData[]) {
	return {
		upcomingItems: items.filter((item) => item.actionability !== "fyi"),
		fyiItems: items.filter((item) => item.actionability === "fyi"),
	};
}

function renderItemSection(
	title: string,
	items: DashboardItemData[],
	emptyCopy: string | null = null,
) {
	if (items.length === 0) {
		return emptyCopy ? (
			<section>
				<div className="flex justify-between items-center mb-3.5 mt-1.5">
					<h2 className="font-display font-bold text-base tracking-[-0.01em]">
						{title}
					</h2>
				</div>
				<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] p-6 text-center shadow-[var(--solenne-card-shadow)]">
					<p className="text-sm text-[var(--solenne-text-muted)]">
						{emptyCopy}
					</p>
				</div>
			</section>
		) : null;
	}

	return (
		<section>
			<div className="flex justify-between items-center mb-3.5 mt-1.5">
				<h2 className="font-display font-bold text-base tracking-[-0.01em]">
					{title}
				</h2>
				<span className="font-mono text-[11px] text-[var(--solenne-text-muted)] bg-[var(--muted)] px-2.5 py-0.5 rounded-[10px]">
					{items.length}
				</span>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-3">
				{items.map((item) => {
					const config = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.other;
					const isFyi = item.actionability === "fyi";
					return (
						<div
							key={item._id}
							className="bg-card border border-[var(--border)] rounded-[var(--radius)] p-4 md:px-[18px] shadow-[var(--solenne-card-shadow)] cursor-pointer relative overflow-hidden transition-all duration-150 hover:shadow-[var(--solenne-card-shadow-hover)] hover:border-[var(--solenne-text-faint)] hover:-translate-y-px active:scale-[0.985]"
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
								{item.dueAt !== undefined && (
									<span className="font-mono text-[11px] text-[var(--solenne-text-muted)]">
										{formatDueDate(item.dueAt)}
									</span>
								)}
							</div>

							{item.summary && (
								<div className="text-xs text-[var(--solenne-text-secondary)] mt-2 py-1.5 px-2.5 bg-[var(--background)] rounded-[var(--radius-sm)] leading-[1.4]">
									{item.summary}
								</div>
							)}
						</div>
					);
				})}
			</div>
		</section>
	);
}

export function ItemsList({ householdId }: ItemsListProps) {
	const items = useQuery(api.items.listByHousehold, { householdId });

	if (items === undefined) return null;

	const { upcomingItems, fyiItems } = splitItems(items);

	return (
		<div className="flex flex-col gap-6">
			{renderItemSection(
				"Upcoming",
				upcomingItems,
				items.length === 0
					? "No items yet. Connect an email source to start extracting tasks and events."
					: null,
			)}
			{renderItemSection("FYI", fyiItems)}
		</div>
	);
}
