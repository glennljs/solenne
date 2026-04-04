interface CandidateReviewMetaProps {
	actionability?: "action" | "fyi";
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	location?: string;
	evidenceText?: string;
}

function formatDateTime(ts: number, allDay?: boolean): string {
	const date = new Date(ts);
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
}

function formatTimeRange(
	startAt: number,
	endAt?: number,
	allDay?: boolean,
): string {
	if (endAt) {
		return `${formatDateTime(startAt, allDay)} – ${formatDateTime(endAt, allDay)}`;
	}
	return formatDateTime(startAt, allDay);
}

export function CandidateReviewMeta({
	actionability,
	dueAt,
	startAt,
	endAt,
	allDay,
	location,
	evidenceText,
}: CandidateReviewMetaProps) {
	const hasTime = startAt !== undefined || dueAt !== undefined;

	return (
		<div className="flex flex-col gap-1.5 mt-2 text-[11px] text-[var(--solenne-text-muted)] font-mono">
			{actionability === "fyi" && <div>FYI item</div>}

			{/* Date/time row */}
			{hasTime && (
				<div>
					{startAt !== undefined
						? formatTimeRange(startAt, endAt, allDay)
						: `Due ${formatDateTime(dueAt!, allDay)}`}
				</div>
			)}

			{/* Location row */}
			{location && <div>📍 {location}</div>}

			{/* Evidence row */}
			{evidenceText && (
				<div className="text-[var(--solenne-text-secondary)] italic leading-[1.4]">
					"{evidenceText}"
				</div>
			)}
		</div>
	);
}
