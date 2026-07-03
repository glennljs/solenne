import type { WidgetSnapshot } from "@convex/widget";

import { buildTodayWidgetTimeline } from "./todayWidgetTimeline";

const HOUR_MS = 3_600_000;
// Noon EDT on Friday 2026-07-03 (America/New_York, UTC-4).
const NOON_EDT = Date.UTC(2026, 6, 3, 16);
const MIDNIGHT = Date.UTC(2026, 6, 4, 4);

const makeSnapshot = (
	overrides: Partial<WidgetSnapshot> = {},
): WidgetSnapshot => ({
	schemaVersion: 1,
	generatedAt: NOON_EDT,
	householdName: "Home",
	timezone: "America/New_York",
	inbox: { count: 3, candidateCount: 1, overdueCount: 1, needsActionCount: 1 },
	days: [
		{
			dateKey: "2026-07-03",
			events: [
				{
					id: "event-1",
					title: "Dentist — Leo",
					startAt: NOON_EDT + 3 * HOUR_MS,
					endAt: NOON_EDT + 4 * HOUR_MS,
					allDay: false,
					type: "event",
					location: null,
					mine: true,
				},
			],
			due: [
				{
					id: "due-1",
					title: "Pay camp fee",
					dueAt: NOON_EDT - 24 * HOUR_MS,
					allDay: false,
					type: "payment",
					overdue: true,
					mine: false,
				},
			],
		},
		{
			dateKey: "2026-07-04",
			events: [
				{
					id: "event-2",
					title: "Swim lesson",
					startAt: NOON_EDT + 24 * HOUR_MS,
					endAt: null,
					allDay: false,
					type: "event",
					location: null,
					mine: false,
				},
			],
			due: [],
		},
	],
	...overrides,
});

test("builds now, event-end, midnight, and stale entries", () => {
	const entries = buildTodayWidgetTimeline(makeSnapshot(), NOON_EDT);

	expect(entries.map((entry) => entry.date.getTime())).toEqual([
		NOON_EDT,
		NOON_EDT + 4 * HOUR_MS,
		MIDNIGHT,
		MIDNIGHT + 24 * HOUR_MS,
	]);

	const first = entries[0]!.props;
	expect(first.state).toBe("ready");
	expect(first.inboxCount).toBe(3);
	expect(first.rows.map((row) => row.title)).toEqual([
		"Dentist — Leo",
		"Pay camp fee",
	]);
	expect(first.rows[0]).toMatchObject({
		kind: "event",
		mine: true,
		overdue: false,
		url: "solenne://calendar",
	});
	expect(first.rows[1]).toMatchObject({
		kind: "due",
		timeLabel: "Overdue",
		overdue: true,
		url: "solenne://inbox?itemId=due-1",
	});
	expect(first.nextUp?.title).toBe("Dentist — Leo");
	expect(first.extraCount).toBe(1);

	// After the dentist appointment ends, only the due row remains.
	const afterEvent = entries[1]!.props;
	expect(afterEvent.rows.map((row) => row.title)).toEqual(["Pay camp fee"]);

	// At household-local midnight, tomorrow's data becomes today.
	const rollover = entries[2]!.props;
	expect(rollover.state).toBe("ready");
	expect(rollover.rows.map((row) => row.title)).toEqual(["Swim lesson"]);

	expect(entries[3]!.props.state).toBe("stale");
});

test("a day-old snapshot still renders the correct day by dateKey", () => {
	// The snapshot was generated on July 3, but it is now July 4 at 9am local.
	const nextMorning = Date.UTC(2026, 6, 4, 13);
	const entries = buildTodayWidgetTimeline(makeSnapshot(), nextMorning);

	const first = entries[0]!.props;
	expect(first.state).toBe("ready");
	expect(first.rows.map((row) => row.title)).toEqual(["Swim lesson"]);

	// There is no data for July 5, so midnight degrades to stale.
	const last = entries[entries.length - 1]!.props;
	expect(last.state).toBe("stale");
});

test("a snapshot with no matching day renders stale immediately", () => {
	const nextWeek = Date.UTC(2026, 6, 10, 13);
	const entries = buildTodayWidgetTimeline(makeSnapshot(), nextWeek);

	expect(entries).toHaveLength(1);
	expect(entries[0]!.props.state).toBe("stale");
});

test("an empty day renders the quiet state with no rows", () => {
	const snapshot = makeSnapshot({
		days: [
			{ dateKey: "2026-07-03", events: [], due: [] },
			{ dateKey: "2026-07-04", events: [], due: [] },
		],
	});
	const entries = buildTodayWidgetTimeline(snapshot, NOON_EDT);

	const first = entries[0]!.props;
	expect(first.rows).toEqual([]);
	expect(first.nextUp).toBeUndefined();
	expect(first.extraCount).toBe(0);
});
