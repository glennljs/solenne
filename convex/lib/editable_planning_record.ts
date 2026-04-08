type EditablePlanningRecordFields = {
	title: string;
	summary: string | null;
	location: string | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
};

export function normalizeOptionalString(value: string | null | undefined) {
	if (value === null || value === undefined) return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

export function normalizeEditablePlanningRecordFields(
	args: EditablePlanningRecordFields,
) {
	return {
		title: args.title.trim(),
		summary: normalizeOptionalString(args.summary),
		location: normalizeOptionalString(args.location),
		dueAt: args.dueAt ?? undefined,
		startAt: args.startAt ?? undefined,
		endAt: args.endAt ?? undefined,
		allDay: args.allDay ?? undefined,
	};
}
