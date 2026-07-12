import { describe, expect, test } from "vitest";
import {
	formatCompletedLabel,
	formatItemDateLabel,
	formatRelativeDay,
	getCompletedRelativeLabel,
	getDaysOverdue,
	getDueSoonRelativeLabel,
	getItemType,
	getItemTypeLabel,
	groupEventsByMonth,
	groupDueItemsByMonth,
	groupItemsIntoInboxSections,
	type InboxItemLike,
} from "./index";

const DAY_MS = 86_400_000;

const makeItem = (overrides: Partial<InboxItemLike>): InboxItemLike => ({
	_id: "item",
	actionability: "action",
	type: "task",
	title: "Test",
	status: "active",
	...overrides,
});

describe("groupItemsIntoInboxSections", () => {
	const now = new Date(2026, 3, 23, 12, 0, 0).getTime();

	test("places past-due open deadlines in overdue", () => {
		const item = makeItem({ _id: "a", dueAt: now - 2 * DAY_MS });
		const sections = groupItemsIntoInboxSections([item], now);
		expect(sections.overdue.map((i) => i._id)).toEqual(["a"]);
		expect(sections.needsAction).toHaveLength(0);
	});

	test("keeps past start-only events out of overdue", () => {
		const item = makeItem({ _id: "b", type: "event", startAt: now - 2 * DAY_MS });
		const sections = groupItemsIntoInboxSections([item], now);
		expect(sections.overdue).toHaveLength(0);
		expect(sections.needsAction).toHaveLength(0);
		expect(sections.upcomingEvents).toHaveLength(0);
	});

	test("places due items within 7 days in needs action", () => {
		const item = makeItem({ _id: "c", dueAt: now + 3 * DAY_MS });
		const sections = groupItemsIntoInboxSections([item], now);
		expect(sections.needsAction.map((i) => i._id)).toEqual(["c"]);
	});

	test("splits action items into near and later due-date buckets", () => {
		const items = [
			makeItem({ _id: "soon-action", dueAt: now + 2 * DAY_MS }),
			makeItem({ _id: "later-action", dueAt: now + 20 * DAY_MS }),
		];
		const sections = groupItemsIntoInboxSections(items, now);
		expect(sections.needsAction.map((i) => i._id)).toEqual(["soon-action"]);
		expect(sections.laterNeedsAction.map((i) => i._id)).toEqual([
			"later-action",
		]);
	});

	test("splits events into upcoming (<=7d) and later (>7d) buckets", () => {
		const items = [
			makeItem({ _id: "soon", type: "event", startAt: now + 2 * DAY_MS }),
			makeItem({ _id: "later", type: "event", startAt: now + 20 * DAY_MS }),
			makeItem({
				_id: "later-fyi",
				actionability: "fyi",
				type: "event",
				startAt: now + 45 * DAY_MS,
			}),
		];
		const sections = groupItemsIntoInboxSections(items, now);
		expect(sections.upcomingEvents.map((i) => i._id)).toEqual(["soon"]);
		expect(sections.laterEvents.map((i) => i._id)).toEqual([
			"later",
			"later-fyi",
		]);
	});

	test("sorts realistic inbox sections while ignoring dismissed and stale completed items", () => {
		const items = [
			makeItem({ _id: "dismissed", status: "dismissed", dueAt: now - DAY_MS }),
			makeItem({ _id: "overdue-later", dueAt: now - DAY_MS }),
			makeItem({ _id: "overdue-earlier", dueAt: now - 3 * DAY_MS }),
			makeItem({ _id: "action-without-date" }),
			makeItem({ _id: "due-sooner", dueAt: now + DAY_MS }),
			makeItem({ _id: "due-later", dueAt: now + 2 * DAY_MS }),
			makeItem({
				_id: "future-action-event",
				type: "event",
				startAt: now + 2 * DAY_MS,
			}),
			makeItem({
				_id: "future-fyi",
				actionability: "fyi",
				type: "event",
				startAt: now + DAY_MS,
			}),
			makeItem({
				_id: "done-recent",
				status: "done",
				completedAt: now - DAY_MS,
			}),
			makeItem({
				_id: "done-newer",
				status: "done",
				completedAt: now - 2 * 60 * 60 * 1000,
			}),
			makeItem({
				_id: "done-old",
				status: "done",
				completedAt: now - 20 * DAY_MS,
			}),
		];

		const sections = groupItemsIntoInboxSections(items, now);

		expect(sections.overdue.map((i) => i._id)).toEqual([
			"overdue-earlier",
			"overdue-later",
		]);
		expect(sections.needsAction.map((i) => i._id)).toEqual([
			"due-sooner",
			"due-later",
			"action-without-date",
		]);
		expect(sections.upcomingEvents.map((i) => i._id)).toEqual([
			"future-fyi",
			"future-action-event",
		]);
		expect(sections.done.map((i) => i._id)).toEqual([
			"done-newer",
			"done-recent",
		]);
	});

	test("treats all-day due items as due at the end of the selected day", () => {
		const today = new Date(2026, 3, 23).getTime();
		const morning = new Date(2026, 3, 23, 9, 0).getTime();
		const tomorrowMorning = new Date(2026, 3, 24, 9, 0).getTime();

		expect(
			groupItemsIntoInboxSections(
				[makeItem({ dueAt: today, allDay: true })],
				morning,
			).overdue,
		).toHaveLength(0);
		expect(
			groupItemsIntoInboxSections(
				[makeItem({ dueAt: today, allDay: true })],
				tomorrowMorning,
			).overdue,
		).toHaveLength(1);
	});
});

describe("item display helpers", () => {
	test("groups future actions by due month", () => {
		const now = new Date(2026, 3, 23, 12, 0).getTime();
		const groups = groupDueItemsByMonth(
			[
				{ dueAt: new Date(2026, 4, 5).getTime(), title: "May" },
				{ dueAt: new Date(2026, 5, 5).getTime(), title: "June" },
			],
			now,
		);

		expect(groups.map((group) => group.label)).toEqual(["May", "June"]);
	});

	test("formats all-day due dates", () => {
		const dueAt = new Date(2026, 3, 10).getTime();
		expect(formatItemDateLabel({ dueAt, allDay: true })).toBe("Due Fri, Apr 10");
	});

	test("formats timed ranges and omits date labels when no item date exists", () => {
		const startAt = new Date(2026, 3, 10, 9, 15).getTime();
		const endAt = new Date(2026, 3, 10, 10, 45).getTime();

		expect(formatItemDateLabel({ startAt, endAt })).toBe(
			"Fri, Apr 10, 9:15 AM - Fri, Apr 10, 10:45 AM",
		);
		expect(formatItemDateLabel({})).toBeNull();
	});

	test("normalizes unknown item types to other", () => {
		expect(getItemType("missing")).toBe("other");
		expect(getItemType("payment")).toBe("payment");
		expect(getItemTypeLabel("pickup")).toBe("Pickup");
		expect(getItemTypeLabel("not-a-real-type")).toBe("Other");
	});

	test("formats relative day labels for parent-facing inbox groups", () => {
		const now = new Date(2026, 3, 23, 12, 0).getTime();

		expect(formatRelativeDay(now, "Due", now)).toBe("Today");
		expect(formatRelativeDay(now + DAY_MS, "Due", now)).toBe("Tomorrow");
		expect(formatRelativeDay(now - DAY_MS, "Due", now)).toBe("Yesterday");
		expect(formatRelativeDay(now + 3 * DAY_MS, "Due", now)).toBe("Due Sunday");
		expect(formatRelativeDay(now + 12 * DAY_MS, "Due", now)).toBe("Due May 5");
	});

	test("formats completion and due-soon labels without inventing dates", () => {
		const now = new Date(2026, 3, 23, 12, 0).getTime();

		expect(formatCompletedLabel(undefined, now)).toBe("Completed");
		expect(formatCompletedLabel(now, now)).toBe("Completed today");
		expect(formatCompletedLabel(now - DAY_MS, now)).toBe("Completed yesterday");
		expect(formatCompletedLabel(now - 3 * DAY_MS, now)).toBe("Completed Apr 20");
		expect(getDueSoonRelativeLabel({ dueAt: now }, now)).toBe("Due today");
		expect(getDueSoonRelativeLabel({ dueAt: now + DAY_MS }, now)).toBe(
			"Due tomorrow",
		);
		expect(getDueSoonRelativeLabel({ dueAt: now + 3 * DAY_MS }, now)).toBeNull();
		expect(getDueSoonRelativeLabel({}, now)).toBeNull();
		expect(getCompletedRelativeLabel({ completedAt: now }, now)).toBe(
			"Completed today",
		);
		expect(getCompletedRelativeLabel({}, now)).toBeNull();
	});

	test("counts overdue days from due boundaries", () => {
		const now = new Date(2026, 3, 23, 12, 0).getTime();
		const yesterday = new Date(2026, 3, 22).getTime();

		expect(getDaysOverdue({}, now)).toBe(0);
		expect(getDaysOverdue({ dueAt: now - 2 * DAY_MS }, now)).toBe(2);
		expect(getDaysOverdue({ dueAt: yesterday, allDay: true }, now)).toBe(1);
	});
});

describe("groupEventsByMonth", () => {
	const now = new Date(2026, 4, 25, 12, 0).getTime();

	test("buckets chronologically by month and appends year only across years", () => {
		const items = [
			{ _id: "jun-a", startAt: new Date(2026, 5, 3).getTime() },
			{ _id: "jun-b", startAt: new Date(2026, 5, 18).getTime() },
			{ _id: "jul", startAt: new Date(2026, 6, 1).getTime() },
			{ _id: "jan-next", startAt: new Date(2027, 0, 9).getTime() },
		];

		const groups = groupEventsByMonth(items, now);

		expect(groups.map((group) => group.label)).toEqual([
			"June",
			"July",
			"January 2027",
		]);
		expect(groups[0]?.items.map((i) => i._id)).toEqual(["jun-a", "jun-b"]);
	});

	test("ignores items without a start time", () => {
		const items: { _id: string; startAt?: number }[] = [{ _id: "no-date" }];
		const groups = groupEventsByMonth(items, now);
		expect(groups).toHaveLength(0);
	});
});
