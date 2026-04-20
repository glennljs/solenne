import type { TypeBadgeItemType } from "@solenne/ui";
import type { CSSProperties } from "react";

type ItemTypeConfig = {
	label: string;
	dotClass: string;
	badgeClass: string;
	color: string;
	textColor: string;
	softColor: string;
	borderColor: string;
};

export const ITEM_TYPE_ORDER = [
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"fyi",
	"other",
] as const satisfies readonly TypeBadgeItemType[];

export const CALENDAR_LEGEND_ITEM_TYPES = [
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"fyi",
] as const satisfies readonly TypeBadgeItemType[];

const createTypeConfig = (
	type: Exclude<TypeBadgeItemType, "other">,
	label: string,
	dotClass: string,
	badgeClass: string,
): ItemTypeConfig => {
	const color = `var(--ui-color-type-${type})`;

	return {
		label,
		dotClass,
		badgeClass,
		color,
		textColor: `color-mix(in srgb, ${color} 74%, black)`,
		softColor: `color-mix(in srgb, ${color} 26%, white)`,
		borderColor: `color-mix(in srgb, ${color} 42%, white)`,
	};
};

export const TYPE_CONFIG: Record<TypeBadgeItemType, ItemTypeConfig> = {
	task: createTypeConfig(
		"task",
		"Task",
		"bg-type-task",
		"bg-type-task/20 text-type-task ring-1 ring-inset ring-type-task/30",
	),
	event: createTypeConfig(
		"event",
		"Event",
		"bg-type-event",
		"bg-type-event/20 text-type-event ring-1 ring-inset ring-type-event/30",
	),
	deadline: createTypeConfig(
		"deadline",
		"Deadline",
		"bg-type-deadline",
		"bg-type-deadline/20 text-type-deadline ring-1 ring-inset ring-type-deadline/30",
	),
	payment: createTypeConfig(
		"payment",
		"Payment",
		"bg-type-payment",
		"bg-type-payment/20 text-type-payment ring-1 ring-inset ring-type-payment/30",
	),
	form: createTypeConfig(
		"form",
		"Form",
		"bg-type-form",
		"bg-type-form/20 text-type-form ring-1 ring-inset ring-type-form/30",
	),
	pickup: createTypeConfig(
		"pickup",
		"Pickup",
		"bg-type-pickup",
		"bg-type-pickup/20 text-type-pickup ring-1 ring-inset ring-type-pickup/30",
	),
	bring: createTypeConfig(
		"bring",
		"Bring",
		"bg-type-bring",
		"bg-type-bring/20 text-type-bring ring-1 ring-inset ring-type-bring/30",
	),
	fyi: createTypeConfig(
		"fyi",
		"FYI",
		"bg-type-fyi",
		"bg-type-fyi/20 text-type-fyi ring-1 ring-inset ring-type-fyi/30",
	),
	other: {
		label: "Other",
		dotClass: "bg-oat",
		badgeClass: "bg-oat text-espresso-75 ring-1 ring-inset ring-oat",
		color: "var(--ui-color-espresso-75)",
		textColor: "var(--ui-color-espresso-75)",
		softColor: "var(--surface-container-low)",
		borderColor: "var(--outline-variant)",
	},
};

export const getItemType = (type: string): TypeBadgeItemType => {
	const typedValue = type as TypeBadgeItemType;
	return ITEM_TYPE_ORDER.includes(typedValue) ? typedValue : "other";
};

export const getItemTypeConfig = (type: string) =>
	TYPE_CONFIG[getItemType(type)];

export const getItemTypeLabel = (type: string) => getItemTypeConfig(type).label;

export const getItemTypeDotClass = (type: string) =>
	getItemTypeConfig(type).dotClass;

export const getItemTypeBadgeClass = (type: string) =>
	getItemTypeConfig(type).badgeClass;

export const getItemTypeColor = (type: string) => getItemTypeConfig(type).color;

export const getItemTypeChoiceStyles = (
	isActive: boolean,
	type: string,
): CSSProperties => {
	const config = getItemTypeConfig(type);

	if (isActive) {
		return {
			background: config.softColor,
			borderColor: config.borderColor,
			color: config.textColor,
		};
	}

	return {
		background: "var(--surface-container-low)",
		borderColor: "transparent",
		color: "var(--solenne-text-muted)",
	};
};
