import type { ComponentProps } from "react";
import type { Feather } from "@expo/vector-icons";

import type { TypeBadgeItemType } from "@/design/primitives";
import { solenneColors, solenneSpacing } from "@/design/tokens";
import type { DemoItem } from "@/demo/demoData";

export type FeatherIconName = ComponentProps<typeof Feather>["name"];
export type ViewMode = "month" | "week" | "day";

export const TODAY = new Date("2026-05-01T09:00:00+08:00");
export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const MAX_DOTS_PER_DAY = 3;
export const MONTH_COLUMN_COUNT = 7;
export const MONTH_ROW_HEIGHT = 48;
export const MONTH_GRID_HORIZONTAL_INSET = solenneSpacing[2];

export const startOfDay = (date: Date) =>
	new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const addDays = (date: Date, days: number) => {
	const next = new Date(date);
	next.setDate(next.getDate() + days);
	return next;
};

export const isSameDay = (a: Date, b: Date) =>
	a.getFullYear() === b.getFullYear() &&
	a.getMonth() === b.getMonth() &&
	a.getDate() === b.getDate();

export const isSameMonth = (a: Date, b: Date) =>
	a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

export const formatDateKey = (date: Date) => {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
};

export const startOfWeekMonday = (date: Date) => {
	const offset = (date.getDay() + 6) % 7;
	return startOfDay(addDays(date, -offset));
};

export const buildMonthGrid = (anchor: Date) => {
	const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
	const start = startOfWeekMonday(firstOfMonth);
	return Array.from({ length: 42 }, (_, index) => addDays(start, index));
};

export const itemDate = (item: DemoItem) => item.primaryDateAt ?? item.startAt ?? item.dueAt;

export const groupItemsByDate = (items: DemoItem[]) => {
	const map = new Map<string, DemoItem[]>();
	for (const item of items) {
		const timestamp = itemDate(item);
		if (timestamp === undefined) continue;
		const key = formatDateKey(new Date(timestamp));
		const bucket = map.get(key) ?? [];
		bucket.push(item);
		map.set(key, bucket);
	}
	for (const bucket of map.values()) {
		bucket.sort((a, b) => (itemDate(a) ?? 0) - (itemDate(b) ?? 0));
	}
	return map;
};

export const formatMonthYear = (date: Date) =>
	date.toLocaleDateString("en-US", { month: "long", year: "numeric" });

export const formatWeekRange = (weekStart: Date) => {
	const weekEnd = addDays(weekStart, 6);
	if (isSameMonth(weekStart, weekEnd)) {
		return `${weekStart.toLocaleDateString("en-US", { month: "short" })} ${weekStart.getDate()} – ${weekEnd.getDate()}`;
	}
	return `${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
};

export const formatLongDay = (date: Date) =>
	date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

export const formatShortWeekday = (date: Date) =>
	date.toLocaleDateString("en-US", { weekday: "short" });

export const formatTime = (timestamp: number) =>
	new Date(timestamp).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

export const formatItemTime = (item: DemoItem) => {
	if (item.allDay) return "All day";
	if (item.startAt !== undefined && item.endAt !== undefined && item.endAt !== item.startAt) {
		return `${formatTime(item.startAt)} – ${formatTime(item.endAt)}`;
	}
	const stamp = itemDate(item);
	return stamp !== undefined ? formatTime(stamp) : null;
};

export const typeDotColors: Record<TypeBadgeItemType, string> = {
	task: solenneColors.typeTask,
	event: solenneColors.typeEvent,
	deadline: solenneColors.typeDeadline,
	payment: solenneColors.typePayment,
	form: solenneColors.typeForm,
	pickup: solenneColors.typePickup,
	bring: solenneColors.typeBring,
	fyi: solenneColors.typeFyi,
	other: solenneColors.stone
};
