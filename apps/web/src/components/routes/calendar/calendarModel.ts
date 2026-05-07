import {
	addDays,
	calendarWeekdayFullLabels,
	calendarWeekdayLabels,
	formatDateKey,
	formatItemTime,
	getCalendarRangeLabel,
	getCalendarShortRangeLabel,
	getDaysInMonth,
	getDayLabel,
	getMondayOffset,
	getMonthGridDays,
	getMonthLabel,
	getOffsetVisibleRange,
	getVisibleRange,
	getWeekDays,
	getWeekLabel,
	groupCalendarItemsByDate,
	isSameDay,
	isSameMonth,
	startOfDay,
	type CalendarItemsByDate,
	type ViewMode,
} from "@solenne/calendar";
import {
	CALENDAR_LEGEND_ITEM_TYPES,
	getItemType,
	getItemTypeBadgeClass,
	getItemTypeColor,
	getItemTypeDotClass,
	getItemTypeLabel,
	ITEM_TYPE_ORDER,
} from "@/lib/itemTypeConfig";
import type { CalendarItemType } from "./calendarTypes";

export const calendarItemTypes = ITEM_TYPE_ORDER;

export const calendarLegendItemTypes = CALENDAR_LEGEND_ITEM_TYPES;

export const getCalendarItemType = (type: string): CalendarItemType => {
	return getItemType(type);
};

export const getCalendarItemTypeLabel = (type: string) =>
	getItemTypeLabel(type);

export const getCalendarItemDotClass = (type: string) =>
	getItemTypeDotClass(type);

export const getCalendarItemBadgeClass = (type: string) =>
	getItemTypeBadgeClass(type);

export const getCalendarItemColor = (type: string) => getItemTypeColor(type);

export {
	addDays,
	calendarWeekdayFullLabels,
	calendarWeekdayLabels,
	formatDateKey,
	formatItemTime,
	getCalendarRangeLabel,
	getCalendarShortRangeLabel,
	getDayLabel,
	getDaysInMonth,
	getMondayOffset,
	getMonthGridDays,
	getMonthLabel,
	getOffsetVisibleRange,
	getVisibleRange,
	getWeekDays,
	getWeekLabel,
	groupCalendarItemsByDate,
	isSameDay,
	isSameMonth,
	startOfDay,
	type CalendarItemsByDate,
	type ViewMode,
};
