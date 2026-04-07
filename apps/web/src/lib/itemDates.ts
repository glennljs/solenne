type PrimaryDateLike = {
	primaryDateAt?: number;
	startAt?: number;
	dueAt?: number;
};

type ItemDateDisplayLike = PrimaryDateLike & {
	endAt?: number;
	allDay?: boolean;
};

const formatDateTime = (timestamp: number, allDay?: boolean) => {
	const date = new Date(timestamp);
	if (allDay) {
		return date.toLocaleDateString("en-US", {
			weekday: "short",
			month: "short",
			day: "numeric",
		});
	}
	return date.toLocaleString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
};

export const getPrimaryDateAt = (item: PrimaryDateLike): number | undefined =>
	item.primaryDateAt ?? item.startAt ?? item.dueAt;

export const compareByPrimaryDate = (a: PrimaryDateLike, b: PrimaryDateLike) =>
	(getPrimaryDateAt(a) ?? Number.POSITIVE_INFINITY) -
	(getPrimaryDateAt(b) ?? Number.POSITIVE_INFINITY);

export const formatItemDateLabel = (
	item: ItemDateDisplayLike,
): string | null => {
	if (item.startAt !== undefined) {
		if (item.endAt !== undefined) {
			return `${formatDateTime(item.startAt, item.allDay)} - ${formatDateTime(item.endAt, item.allDay)}`;
		}
		return formatDateTime(item.startAt, item.allDay);
	}
	if (item.dueAt !== undefined) {
		return `Due ${formatDateTime(item.dueAt, item.allDay)}`;
	}
	return null;
};
