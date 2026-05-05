import type { TypeBadgeItemType } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import { demoMessages, type DemoItem } from "@/demo/demoData";

export const NOW = new Date("2026-05-01T09:00:00+08:00").getTime();
export const DAY = 24 * 60 * 60 * 1000;
export const UPCOMING_WINDOW_DAYS = 7;

export const FIRST_NAME_BY_USER_ID: Record<string, string> = {
	"users:olivia": "Olivia",
	"users:marcus": "Marcus"
};

export type GroupedItems = {
	overdue: DemoItem[];
	needsAction: DemoItem[];
	upcoming: DemoItem[];
	waiting: DemoItem[];
};

export const groupDemoItems = (items: DemoItem[]): GroupedItems => {
	const needsActionDueEnd = NOW + UPCOMING_WINDOW_DAYS * DAY;
	const groups: GroupedItems = {
		overdue: [],
		needsAction: [],
		upcoming: [],
		waiting: []
	};
	for (const item of items) {
		if (item.status === "waiting") {
			groups.waiting.push(item);
			continue;
		}
		if (item.status !== "active" && item.status !== "new") continue;
		if (item.dueAt !== undefined) {
			if (item.dueAt < NOW) groups.overdue.push(item);
			else if (item.dueAt <= needsActionDueEnd) groups.needsAction.push(item);
			continue;
		}
		if (item.startAt !== undefined) {
			if (item.startAt >= NOW && item.startAt <= needsActionDueEnd) {
				groups.upcoming.push(item);
			}
			continue;
		}
		groups.needsAction.push(item);
	}
	return groups;
};

export const formatRelativeDay = (timestamp: number): string => {
	const startOfToday = new Date(NOW);
	startOfToday.setHours(0, 0, 0, 0);
	const startOfTarget = new Date(timestamp);
	startOfTarget.setHours(0, 0, 0, 0);
	const diff = Math.round((startOfTarget.getTime() - startOfToday.getTime()) / DAY);
	if (diff === 0) return "Today";
	if (diff === 1) return "Tomorrow";
	if (diff === -1) return "Yesterday";
	if (diff > 1 && diff <= 6) {
		return new Date(timestamp).toLocaleDateString("en-US", { weekday: "long" });
	}
	return new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export const formatTime = (timestamp: number) =>
	new Date(timestamp).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit"
	});

export const daysOverdue = (timestamp: number) =>
	Math.max(1, Math.ceil((NOW - timestamp) / DAY));

export const messagesById = new Map(demoMessages.map((message) => [message._id, message]));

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

export const getTypeDotColor = (type: TypeBadgeItemType) => typeDotColors[type];
