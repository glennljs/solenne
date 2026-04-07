type PrimaryDateLike = {
	primaryDateAt?: number;
	startAt?: number;
	dueAt?: number;
};

export const getPrimaryDateAt = (item: PrimaryDateLike): number | undefined =>
	item.primaryDateAt ?? item.startAt ?? item.dueAt;
