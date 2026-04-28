import type { Id, TableNames } from "@convex/_generated/dataModel";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import type { InboxItem } from "./inboxTypes";

const HOUR_MS = 3_600_000;

const demoId = <TableName extends TableNames>(value: string) =>
	value as Id<TableName>;

const atStartOfDay = (timestamp: number, dayOffset: number) => {
	const date = new Date(timestamp);
	return new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate() + dayOffset,
	).getTime();
};

const atHour = (timestamp: number, dayOffset: number, hour: number) => {
	const dayStart = atStartOfDay(timestamp, dayOffset);
	return dayStart + hour * HOUR_MS;
};

export const getTourPreviewRows = <TCandidate, TItem>({
	isDemoPreviewActive,
	candidates,
	items,
	demoCandidates,
	demoItems,
	hasVisibleItems,
}: {
	isDemoPreviewActive: boolean;
	candidates: TCandidate[];
	items: TItem[];
	demoCandidates: TCandidate[];
	demoItems: TItem[];
	hasVisibleItems?: boolean;
}) => ({
	candidates:
		isDemoPreviewActive && candidates.length === 0
			? demoCandidates
			: candidates,
	items:
		isDemoPreviewActive && (items.length === 0 || hasVisibleItems === false)
			? demoItems
			: items,
});

export const buildTourDemoCandidates = (
	now = Date.now(),
): CandidateReviewItemData[] => {
	const receivedAt = now - 2 * HOUR_MS;
	return [
		{
			_id: demoId<"extractionCandidates">("tour_demo_candidate_permission"),
			updatedAt: now,
			actionability: "action",
			itemType: "form",
			title: "[Demo] Sign spring field trip permission slip",
			summary: "Return the signed form before class leaves for the museum.",
			dueAt: atStartOfDay(now, 2),
			allDay: true,
			confidenceScore: 0.93,
			requiresReview: true,
			evidenceText: "Please send back the permission slip by Friday.",
			message: {
				_id: demoId<"messages">("tour_demo_message_field_trip"),
				subject: "Grade 3 museum visit permission slip",
				fromName: "Oakridge Primary",
				fromAddress: "office@oakridge.example",
				receivedAt,
				snippet:
					"Please send back the permission slip by Friday so we can confirm numbers.",
			},
		},
		{
			_id: demoId<"extractionCandidates">("tour_demo_candidate_bring"),
			updatedAt: now - HOUR_MS,
			actionability: "action",
			itemType: "bring",
			title: "[Demo] Pack sports day water bottle and house shirt",
			summary: "Students should bring a labeled bottle and wear house colors.",
			startAt: atStartOfDay(now, 4),
			allDay: true,
			confidenceScore: 0.88,
			requiresReview: true,
			evidenceText: "Bring a water bottle and wear your house shirt.",
			message: {
				_id: demoId<"messages">("tour_demo_message_sports_day"),
				subject: "Sports day reminders",
				fromName: "PE Department",
				fromAddress: "pe@oakridge.example",
				receivedAt: receivedAt - HOUR_MS,
				snippet:
					"Sports day is next week. Bring a water bottle and wear your house shirt.",
			},
		},
	];
};

export const buildTourDemoItems = (
	ownerUserId?: Id<"users">,
	now = Date.now(),
): InboxItem[] => [
	{
		_id: demoId<"items">("tour_demo_item_overdue"),
		actionability: "action",
		type: "payment",
		title: "[Demo] Pay art club materials fee",
		summary: "Small materials fee for the spring art club.",
		primaryDateAt: atStartOfDay(now, -1),
		dueAt: atStartOfDay(now, -1),
		allDay: true,
		status: "new",
	},
	{
		_id: demoId<"items">("tour_demo_item_due_soon"),
		actionability: "action",
		type: "deadline",
		title: "[Demo] Upload reading log",
		summary: "Add this week's reading minutes to the parent portal.",
		primaryDateAt: atStartOfDay(now, 1),
		dueAt: atStartOfDay(now, 1),
		allDay: true,
		status: "active",
		ownerUserId,
	},
	{
		_id: demoId<"items">("tour_demo_item_event"),
		actionability: "fyi",
		type: "event",
		title: "[Demo] Class assembly",
		summary: "Parents are welcome to attend the short class assembly.",
		location: "School hall",
		primaryDateAt: atHour(now, 3, 9),
		startAt: atHour(now, 3, 9),
		endAt: atHour(now, 3, 10),
		allDay: false,
		status: "active",
	},
	{
		_id: demoId<"items">("tour_demo_item_waiting"),
		actionability: "action",
		type: "pickup",
		title: "[Demo] Confirm pickup swap for Friday",
		summary: "Waiting for household confirmation before updating the plan.",
		primaryDateAt: atStartOfDay(now, 2),
		dueAt: atStartOfDay(now, 2),
		allDay: true,
		status: "waiting",
		ownerUserId,
	},
];
