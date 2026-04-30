import type { Id } from "@convex/_generated/dataModel";
import type { TypeBadgeItemType } from "@solenne/ui";

export type ViewMode = "month" | "week" | "day";

export type CalendarItem = {
	_id: Id<"items">;
	actionability: "action" | "fyi";
	type: string;
	title: string;
	summary?: string;
	location?: string;
	primaryDateAt?: number;
	calendarAt: number;
	calendarTimeKind: "start" | "due";
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	status: string;
	ownerUserId?: Id<"users">;
};

export type CalendarItemType = TypeBadgeItemType;

export type CalendarItemsByDate = Map<string, CalendarItem[]>;

export type CalendarItemOpenHandler = (itemId: Id<"items">) => void;

export type CalendarDayZoomHandler = (date: Date) => void;

export type CalendarDayCreateHandler = (date: Date) => void;

export type DrawerState =
	| { type: "closed" }
	| { type: "item"; itemId: Id<"items"> }
	| { type: "create"; initialDay?: number };
