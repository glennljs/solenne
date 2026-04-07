import { getPrimaryDateAt } from "./itemDates";

export const UNDATED_VISIBLE_PRIMARY_DATE_AT = Number.MAX_SAFE_INTEGER;

type VisibleItemLike = {
	status: string;
	primaryDateAt?: number;
	startAt?: number;
	dueAt?: number;
};

export function isItemVisible(status: string) {
	return status !== "dismissed";
}

export function getVisiblePrimaryDateAt(
	item: VisibleItemLike,
): number | undefined {
	if (!isItemVisible(item.status)) {
		return undefined;
	}

	return getPrimaryDateAt(item) ?? UNDATED_VISIBLE_PRIMARY_DATE_AT;
}
