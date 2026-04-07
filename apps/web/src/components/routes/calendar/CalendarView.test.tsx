import type { Id } from "@convex/_generated/dataModel";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { CalendarView } from "./CalendarView";

let items:
	| Array<{
			_id: Id<"items">;
			actionability: "action" | "fyi";
			type: string;
			title: string;
			summary?: string;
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
let selectedItem:
	| {
			_id: Id<"items">;
			updatedAt: number;
			actionability: "action" | "fyi";
			type:
				| "task"
				| "event"
				| "deadline"
				| "payment"
				| "form"
				| "pickup"
				| "bring"
				| "other";
			title: string;
			summary?: string;
			dueAt?: number;
			startAt?: number;
			endAt?: number;
			allDay?: boolean;
			message: null;
	  }
	| null
	| undefined;

vi.mock("convex/react", () => ({
	useMutation: () => async () => undefined,
	useQuery: (_fn: unknown, args: unknown) => {
		if (args && typeof args === "object" && "itemId" in args) {
			return selectedItem;
		}
		return items;
	},
}));

describe("CalendarView", () => {
	beforeEach(() => {
		items = undefined;
		selectedItem = undefined;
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

	test("clicking a day zooms into that day in the detail panel", () => {
		const startAt = new Date("2026-04-08T19:00:00.000Z").getTime();
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-04-07T09:00:00.000Z"));

		items = [
			{
				_id: "item1" as Id<"items">,
				actionability: "action",
				type: "event",
				title: "School concert",
				summary: "Bring snacks",
				calendarAt: startAt,
				calendarTimeKind: "start",
				primaryDateAt: startAt,
				startAt,
				status: "new",
			},
		];
		selectedItem = {
			_id: "item1" as Id<"items">,
			updatedAt: startAt,
			actionability: "action",
			type: "event",
			title: "School concert",
			summary: "Bring snacks",
			startAt,
			message: null,
		};

		render(<CalendarView householdId={"household1" as Id<"households">} />);

		fireEvent.click(screen.getAllByRole("button", { name: "8" })[0]);

		expect(
			screen.getByRole("heading", { name: "Wednesday, April 8, 2026" }),
		).toBeInTheDocument();
		expect(screen.getAllByText("School concert").length).toBeGreaterThan(0);
	});

	test("opens create mode with the selected day prefilled", () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-04-07T09:00:00.000Z"));
		items = [];

		render(<CalendarView householdId={"household1" as Id<"households">} />);

		fireEvent.click(screen.getAllByRole("button", { name: "8" })[0]);
		fireEvent.click(screen.getByRole("button", { name: "Create item" }));

		expect(screen.getByText("New item")).toBeInTheDocument();
		expect(screen.getByRole("checkbox")).toBeChecked();
		expect(screen.getByLabelText("Start")).toHaveValue("2026-04-08");
	});
});
