import { ConvexError } from "convex/values";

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
	const hasPrimaryDate = args.startAt !== null || args.dueAt !== null;
	return {
		title: args.title.trim(),
		summary: normalizeOptionalString(args.summary),
		location: normalizeOptionalString(args.location),
		dueAt: args.dueAt ?? undefined,
		startAt: args.startAt ?? undefined,
		endAt: args.endAt ?? undefined,
		allDay: hasPrimaryDate && args.allDay ? true : undefined,
	};
}

export function validateEditablePlanningRecordTiming(patch: {
	startAt?: number;
	endAt?: number;
	dueAt?: number;
	allDay?: boolean;
}) {
	if (patch.endAt !== undefined && patch.startAt === undefined) {
		throw new ConvexError("End time requires a start time");
	}

	if (patch.startAt !== undefined && patch.dueAt !== undefined) {
		throw new ConvexError("Choose either a start date or a due date");
	}

	if (patch.endAt !== undefined && patch.dueAt !== undefined) {
		throw new ConvexError("Choose either a start date or a due date");
	}

	if (
		patch.startAt !== undefined &&
		patch.endAt !== undefined &&
		patch.endAt < patch.startAt
	) {
		throw new ConvexError(
			patch.allDay
				? "End date must be on or after the start date"
				: "End time must be after the start time",
		);
	}

	if (
		patch.allDay !== true &&
		patch.startAt !== undefined &&
		patch.endAt !== undefined &&
		patch.endAt === patch.startAt
	) {
		throw new ConvexError("End time must be after the start time");
	}
}
