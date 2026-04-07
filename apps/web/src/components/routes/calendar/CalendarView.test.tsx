import type { Id } from "@convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { CalendarView } from "./CalendarView";

let items:
	| Array<{
			_id: Id<"items">;
			actionability: "action" | "fyi";
			type: string;
			title: string;
			calendarAt: number;
			calendarTimeKind: "start" | "due";
			primaryDateAt?: number;
			dueAt?: number;
			startAt?: number;
			endAt?: number;
			allDay?: boolean;
			status: string;
	  }>
	| undefined;

vi.mock("convex/react", () => ({
	useQuery: () => items,
}));

describe("CalendarView", () => {
	beforeEach(() => {
		items = undefined;
		vi.useRealTimers();
	});

	test("groups start-only events on their start date", () => {
		const startAt = new Date("2026-04-07T19:00:00.000Z").getTime();
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-04-07T09:00:00.000Z"));

		items = [
			{
				_id: "item1" as Id<"items">,
				actionability: "action",
				type: "event",
				title: "School concert",
				calendarAt: startAt,
				calendarTimeKind: "start",
				primaryDateAt: startAt,
				startAt,
				status: "new",
			},
		];

		render(<CalendarView householdId={"household1" as Id<"households">} />);

		expect(screen.getAllByText("School concert").length).toBeGreaterThan(0);
	});
});
