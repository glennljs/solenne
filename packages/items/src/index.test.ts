import { describe, expect, test } from "vitest";
import {
	formatItemDateLabel,
	getItemType,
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
});

describe("item display helpers", () => {
	test("formats all-day due dates", () => {
		const dueAt = new Date(2026, 3, 10).getTime();
		expect(formatItemDateLabel({ dueAt, allDay: true })).toBe("Due Fri, Apr 10");
	});

	test("normalizes unknown item types to other", () => {
		expect(getItemType("missing")).toBe("other");
	});
});
