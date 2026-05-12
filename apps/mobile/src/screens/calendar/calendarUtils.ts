import type { Id } from "@convex/_generated/dataModel";
import type { Feather } from "@expo/vector-icons";
import {
	addDays,
	type CalendarItem,
	type CalendarItemsByDate,
	calendarWeekdayLabels,
	formatDateKey,
	formatItemTime,
	getCalendarRangeLabel,
	getMonthGridDays,
	getVisibleRange,
	getWeekDays,
	groupCalendarItemsByDate,
	isSameDay,
	isSameMonth,
	startOfDay,
	type ViewMode,
} from "@solenne/calendar";
import {
	CALENDAR_LEGEND_ITEM_TYPES,
	getItemType,
	getItemTypeLabel,
	type ItemType,
} from "@solenne/items";
import type { ComponentProps } from "react";

import { mixColor, solenneColors, solenneSpacing } from "@/design/tokens";

export type FeatherIconName = ComponentProps<typeof Feather>["name"];
export type MobileCalendarItem = CalendarItem<Id<"items">, Id<"users">>;
export type MobileCalendarItemsByDate = CalendarItemsByDate<MobileCalendarItem>;

export const TODAY = startOfDay(new Date());
export const WEEKDAY_LABELS = calendarWeekdayLabels;
export const MAX_DOTS_PER_DAY = 3;
export const MONTH_COLUMN_COUNT = 7;
export const MONTH_ROW_HEIGHT = 48;
export const MONTH_GRID_HORIZONTAL_INSET = solenneSpacing[2];

export const startOfWeekMonday = (date: Date) => {
	return getWeekDays(date)[0];
};

export const buildMonthGrid = getMonthGridDays;

export const groupItemsByDate = groupCalendarItemsByDate;

export const formatRangeLabel = getCalendarRangeLabel;

export const formatLongDay = (date: Date) =>
	date.toLocaleDateString("en-US", {
		weekday: "long",
		month: "long",
		day: "numeric",
	});

export const formatShortWeekday = (date: Date) =>
	date.toLocaleDateString("en-US", { weekday: "short" });

export const formatCalendarItemTime = formatItemTime;

const typeDotColors: Record<ItemType, string> = {
	task: solenneColors.typeTask,
	event: solenneColors.typeEvent,
	deadline: solenneColors.typeDeadline,
	payment: solenneColors.typePayment,
	form: solenneColors.typeForm,
	pickup: solenneColors.typePickup,
	bring: solenneColors.typeBring,
	fyi: solenneColors.typeFyi,
	other: solenneColors.stone,
};

export const calendarLegendItemTypes = CALENDAR_LEGEND_ITEM_TYPES;

export const getCalendarItemType = getItemType;

export const getTypeDotColor = (type: string) =>
	typeDotColors[getCalendarItemType(type)];

export const getTypeLabel = getItemTypeLabel;

export const getTypeSoftColor = (type: string) =>
	mixColor(getTypeDotColor(type), 0.12, solenneColors.surface);

export {
	addDays,
	formatDateKey,
	getVisibleRange,
	isSameDay,
	isSameMonth,
	startOfDay,
	type ViewMode,
};
