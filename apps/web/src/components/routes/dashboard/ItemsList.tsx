import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";
import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import { Button } from "@/components/ui/button";
import {
	compareByPrimaryDate,
	formatItemDateLabel,
	getPrimaryDateAt,
} from "../../../lib/itemDates";
import { TYPE_CONFIG } from "../../../lib/itemTypeConfig";

interface ItemsListProps {
	householdId: Id<"households">;
}

interface DashboardItemData {
	_id: Id<"items">;
	actionability: "action" | "fyi";
	type: string;
	title: string;
	summary?: string;
	primaryDateAt?: number;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
}

interface DashboardItemListEntry extends DashboardItemData {
	onClick: () => void;
}

type DrawerState =
	| { type: "closed" }
	| { type: "item"; itemId: Id<"items"> }
	| { type: "create" };

function getItemTimestamp(item: DashboardItemData): number | undefined {
	return getPrimaryDateAt(item);
}

function isItemPast(item: DashboardItemData): boolean {
	const ts = getItemTimestamp(item);
	if (ts === undefined) return false;
	return ts < Date.now();
}

function getUrgencyStyle(item: DashboardItemData): CSSProperties {
	const ts = getItemTimestamp(item);
	if (ts === undefined) return {};
	const msUntil = ts - Date.now();
	const days = msUntil / (1000 * 60 * 60 * 24);
	if (days <= 2) return { borderLeft: "3px solid var(--solenne-terracotta)" };
	if (days <= 7) return { borderLeft: "3px solid var(--solenne-amber)" };
	return {};
}

function splitItems(items: DashboardItemData[]) {
	const futureItems = items.filter((item) => !isItemPast(item));
	return {
		upcomingItems: futureItems
			.filter((item) => item.actionability !== "fyi")
			.sort(compareByPrimaryDate),
		fyiItems: futureItems
			.filter((item) => item.actionability === "fyi")
			.sort(compareByPrimaryDate),
	};
}

function renderItemSection(
	title: string,
	items: DashboardItemListEntry[],
	emptyCopy: string | null = null,
	action?: ReactNode,
) {
	if (items.length === 0) {
		return emptyCopy ? (
			<section>
				<div className="flex items-center justify-between mb-4 px-1">
					<h2 className="font-headline text-xl text-[var(--on-surface)]">
						{title}
					</h2>
					{action}
				</div>
				<div className="bg-[var(--surface-container-low)] rounded-lg p-6 text-center">
					<p className="text-sm text-[var(--solenne-text-muted)]">
						{emptyCopy}
					</p>
				</div>
			</section>
		) : null;
	}

	return (
		<section>
			<div className="flex items-center justify-between mb-4 px-1">
				<h2 className="font-headline text-xl text-[var(--on-surface)] flex items-center gap-2">
					{title}
					<span className="text-sm font-body font-normal px-2 py-0.5 bg-[var(--surface-container-high)] rounded-full text-[var(--solenne-text-muted)]">
						{items.length}
					</span>
				</h2>
				{action}
			</div>

			<div className="space-y-3">
				{items.map((item) => {
					const config = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.other;
					const isFyi = item.actionability === "fyi";
					const urgencyStyle = isFyi ? {} : getUrgencyStyle(item);
					const dateLabel = formatItemDateLabel(item);
					return (
						<button
							key={item._id}
							type="button"
							onClick={item.onClick}
							className="group w-full bg-[var(--surface-container-lowest)] rounded-lg p-5 flex flex-col gap-3 text-left transition-all duration-200 hover:shadow-[var(--solenne-card-shadow-hover)] border border-[var(--outline-variant)]/10 cursor-pointer overflow-hidden"
							style={{
								background: isFyi
									? "var(--surface-container-low)"
									: "var(--surface-container-lowest)",
								...urgencyStyle,
							}}
						>
							<div className="flex gap-4 items-start">
								<div
									className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
									style={{
										background: config.softColor,
										color: config.color,
									}}
								>
									<span
										className="material-symbols-outlined"
										style={{ fontSize: "18px" }}
									>
										{getItemIcon(item.type)}
									</span>
								</div>
								<div className="flex-1 min-w-0">
									<div className="flex items-center gap-2 mb-1">
										<span
											className="text-[10px] font-body font-medium uppercase tracking-widest"
											style={{ color: config.color }}
										>
											{config.label}
										</span>
										{isFyi && (
											<span className="text-[10px] font-body font-medium uppercase tracking-widest text-[var(--solenne-blue)]">
												· FYI
											</span>
										)}
									</div>
									<h3 className="font-body font-medium text-[var(--on-surface)] text-base leading-snug">
										{item.title}
									</h3>
									{dateLabel && (
										<p className="text-xs text-[var(--on-surface-variant)] mt-1">
											{dateLabel}
										</p>
									)}
								</div>
							</div>

							{item.summary && (
								<p className="text-sm text-[var(--on-surface-variant)] leading-relaxed px-1">
									{item.summary}
								</p>
							)}
						</button>
					);
				})}
			</div>
		</section>
	);
}

function getItemIcon(type: string): string {
	const icons: Record<string, string> = {
		task: "task_alt",
		event: "event",
		deadline: "schedule",
		payment: "payments",
		form: "description",
		pickup: "directions_car",
		bring: "shopping_bag",
		other: "inbox",
	};
	return icons[type] ?? "inbox";
}

export function ItemsList({ householdId }: ItemsListProps) {
	const items = useQuery(api.items.listByHousehold, { householdId });
	const [drawerState, setDrawerState] = useState<DrawerState>({
		type: "closed",
	});

	if (items === undefined) return null;

	const { upcomingItems, fyiItems } = splitItems(items);
	const createButton = (
		<Button
			type="button"
			variant="outline"
			size="sm"
			onClick={() => setDrawerState({ type: "create" })}
		>
			Create item
		</Button>
	);

	return (
		<div className="flex flex-col gap-8">
			{renderItemSection(
				"Upcoming",
				upcomingItems.map((item) => ({
					...item,
					onClick: () => setDrawerState({ type: "item", itemId: item._id }),
				})),
				upcomingItems.length === 0
					? items.length === 0
						? "No items yet. Connect an email source to start extracting tasks and events."
						: "No action items right now."
					: null,
				createButton,
			)}
			{renderItemSection(
				"FYI",
				fyiItems.map((item) => ({
					...item,
					onClick: () => setDrawerState({ type: "item", itemId: item._id }),
				})),
			)}
			{drawerState.type === "item" ? (
				<PlanningItemDrawer
					mode="item"
					itemId={drawerState.itemId}
					open
					onOpenChange={(open) => {
						if (!open) setDrawerState({ type: "closed" });
					}}
				/>
			) : drawerState.type === "create" ? (
				<PlanningItemDrawer
					mode="create"
					householdId={householdId}
					open
					onOpenChange={(open) => {
						if (!open) setDrawerState({ type: "closed" });
					}}
				/>
			) : null}
		</div>
	);
}
