import {
	type DateFormatPreference,
	type ItemType,
	resolveCandidateTiming,
	resolveRescheduledTiming,
	resolveTimingRange,
} from "@solenne/email-extraction-core/shared";

function offsetMinutesToTimezone(
	offsetMinutes: number | undefined,
): string | undefined {
	if (offsetMinutes === undefined || !Number.isFinite(offsetMinutes)) {
		return undefined;
	}
	const sign = offsetMinutes >= 0 ? "+" : "-";
	const absoluteMinutes = Math.abs(offsetMinutes);
	const hours = String(Math.floor(absoluteMinutes / 60)).padStart(2, "0");
	const minutes = String(absoluteMinutes % 60).padStart(2, "0");
	return `UTC${sign}${hours}:${minutes}`;
}

export function resolveExtractedCandidateTiming(input: {
	itemType: ItemType;
	dueText?: string;
	startText?: string;
	endText?: string;
	allDayHint?: boolean;
	sentAt?: number;
	receivedAt: number;
	timezone?: string;
	dateFormatPreference?: DateFormatPreference | null;
	emailTimezoneOffsetMinutes?: number;
	trustRelativeDates?: boolean;
}) {
	return resolveCandidateTiming({
		itemType: input.itemType,
		dueText: input.dueText,
		startText: input.startText,
		endText: input.endText,
		allDayHint: input.allDayHint,
		sentAt: input.sentAt,
		receivedAt: input.receivedAt,
		timezone:
			input.timezone ??
			offsetMinutesToTimezone(input.emailTimezoneOffsetMinutes) ??
			"UTC",
		dateFormatPreference: input.dateFormatPreference ?? "day_month",
		trustRelativeDates: input.trustRelativeDates,
	});
}

// Range resolution for direct user queries ("what's on next week"), where
// relative phrases name a concrete window rather than an ambiguous deadline.
export function resolveQueryTimingRange(input: {
	text: string;
	anchorMs: number;
	timezone?: string;
	dateFormatPreference?: DateFormatPreference | null;
}) {
	return resolveTimingRange({
		text: input.text,
		anchorMs: input.anchorMs,
		timezone: input.timezone ?? "UTC",
		dateFormatPreference: input.dateFormatPreference ?? "day_month",
	});
}

export function resolveRescheduledItemTiming(input: {
	itemType: ItemType;
	text: string;
	currentDueAt?: number;
	currentStartAt?: number;
	currentEndAt?: number;
	currentAllDay?: boolean;
	anchorMs: number;
	timezone?: string;
	dateFormatPreference?: DateFormatPreference | null;
}) {
	return resolveRescheduledTiming({
		...input,
		timezone: input.timezone ?? "UTC",
		dateFormatPreference: input.dateFormatPreference ?? "day_month",
	});
}
