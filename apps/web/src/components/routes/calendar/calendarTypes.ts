import type { Id } from "@convex/_generated/dataModel";
import type {
	CalendarItem as SharedCalendarItem,
	CalendarItemsByDate as SharedCalendarItemsByDate,
	ViewMode,
} from "@solenne/calendar";
import type { TypeBadgeItemType } from "@solenne/ui";

export type { ViewMode };

export type CalendarItem = SharedCalendarItem<Id<"items">, Id<"users">>;

export type CalendarItemType = TypeBadgeItemType;

export type CalendarItemsByDate = SharedCalendarItemsByDate<CalendarItem>;

export type CalendarItemOpenHandler = (itemId: Id<"items">) => void;

export type CalendarDayZoomHandler = (date: Date) => void;

export type CalendarDayCreateHandler = (date: Date) => void;

export type DrawerState =
	| { type: "closed" }
	| { type: "item"; itemId: Id<"items"> }
	| { type: "create"; initialDay?: number };
