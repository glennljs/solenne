import { describe, expect, test } from "vitest";
import { groupItemsIntoSections } from "./inboxSections";
import type { InboxItem } from "./inboxTypes";

const DAY_MS = 86_400_000;

const makeItem = (overrides: Partial<InboxItem>): InboxItem => ({
	_id: "item" as unknown as InboxItem["_id"],
	actionability: "action",
	type: "task",
	title: "Test",
	status: "active",
	...overrides,
});

describe("groupItemsIntoSections", () => {
	const now = new Date(2026, 3, 23, 12, 0, 0).getTime();

	test("places past-due open deadlines in Overdue", () => {
		const item = makeItem({
			_id: "a" as unknown as InboxItem["_id"],
			type: "deadline",
			status: "new",
			dueAt: now - 2 * DAY_MS,
		});
		const sections = groupItemsIntoSections([item], now);
		expect(sections.overdue.map((i) => i._id)).toEqual([item._id]);
		expect(sections.needsAction).toHaveLength(0);
	});

	test("does not place past startAt-only events in Overdue", () => {
		const item = makeItem({
			_id: "b" as unknown as InboxItem["_id"],
			type: "event",
			status: "new",
			startAt: now - 2 * DAY_MS,
		});
		const sections = groupItemsIntoSections([item], now);
		expect(sections.overdue).toHaveLength(0);
		expect(sections.needsAction).toHaveLength(0);
		expect(sections.upcomingEvents).toHaveLength(0);
	});

	test("places future startAt events in Upcoming events", () => {
		const item = makeItem({
			_id: "c" as unknown as InboxItem["_id"],
			type: "event",
			status: "active",
			startAt: now + 2 * DAY_MS,
		});
		const sections = groupItemsIntoSections([item], now);
		expect(sections.upcomingEvents.map((i) => i._id)).toEqual([item._id]);
		expect(sections.overdue).toHaveLength(0);
	});

	test("places dueAt within 7 days in Needs action", () => {
		const item = makeItem({
			_id: "d" as unknown as InboxItem["_id"],
			type: "deadline",
			status: "active",
			dueAt: now + 3 * DAY_MS,
		});
		const sections = groupItemsIntoSections([item], now);
		expect(sections.needsAction.map((i) => i._id)).toEqual([item._id]);
	});

	test("places undated open action items in Needs action", () => {
		const item = makeItem({
			_id: "h" as unknown as InboxItem["_id"],
			type: "task",
			status: "active",
		});
		const sections = groupItemsIntoSections([item], now);
		expect(sections.needsAction.map((i) => i._id)).toEqual([item._id]);
		expect(sections.overdue).toHaveLength(0);
		expect(sections.upcomingEvents).toHaveLength(0);
	});

	test("places waiting items in Waiting on regardless of date", () => {
		const waitingOverdue = makeItem({
			_id: "e" as unknown as InboxItem["_id"],
			status: "waiting",
			dueAt: now - 5 * DAY_MS,
		});
		const sections = groupItemsIntoSections([waitingOverdue], now);
		expect(sections.waitingOn.map((i) => i._id)).toEqual([waitingOverdue._id]);
		expect(sections.overdue).toHaveLength(0);
	});

	test("places recently completed items in Done", () => {
		const item = makeItem({
			_id: "f" as unknown as InboxItem["_id"],
			status: "done",
			completedAt: now - DAY_MS,
		});
		const sections = groupItemsIntoSections([item], now);
		expect(sections.done.map((i) => i._id)).toEqual([item._id]);
	});

	test("excludes dismissed items from every section", () => {
		const item = makeItem({
			_id: "g" as unknown as InboxItem["_id"],
			status: "dismissed",
			dueAt: now - DAY_MS,
		});
		const sections = groupItemsIntoSections([item], now);
		expect(sections.overdue).toHaveLength(0);
		expect(sections.waitingOn).toHaveLength(0);
		expect(sections.done).toHaveLength(0);
	});
});
