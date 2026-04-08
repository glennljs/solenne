import type { Id } from "@convex/_generated/dataModel";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { formatItemDateLabel } from "../../../lib/itemDates";
import { ItemsList } from "./ItemsList";

let items:
	| Array<{
			_id: Id<"items">;
			actionability: "action" | "fyi";
			type: string;
			title: string;
			summary?: string;
			primaryDateAt?: number;
			dueAt?: number;
			startAt?: number;
			endAt?: number;
			allDay?: boolean;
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

describe("ItemsList", () => {
	beforeEach(() => {
		items = undefined;
		selectedItem = undefined;
		vi.useRealTimers();
	});

	test("renders start-based labels, due-style labels, and primary-date ordering", () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-04-07T08:00:00.000Z"));

		const eventStart = new Date("2026-04-07T19:00:00.000Z").getTime();
		const dueAt = new Date("2026-04-08T23:59:00.000Z").getTime();

		items = [
			{
				_id: "item2" as Id<"items">,
				actionability: "action",
				type: "form",
				title: "Permission slip",
				primaryDateAt: dueAt,
				dueAt,
			},
			{
				_id: "item3" as Id<"items">,
				actionability: "action",
				type: "other",
				title: "Undated note",
			},
			{
				_id: "item1" as Id<"items">,
				actionability: "action",
				type: "event",
				title: "School concert",
				primaryDateAt: eventStart,
				startAt: eventStart,
			},
		];

		render(<ItemsList householdId={"household1" as Id<"households">} />);

		expect(
			screen.getByText(
				formatItemDateLabel({
					startAt: eventStart,
					primaryDateAt: eventStart,
				})!,
			),
		).toBeInTheDocument();
		expect(
			screen.getByText(formatItemDateLabel({ dueAt, primaryDateAt: dueAt })!),
		).toBeInTheDocument();

		const schoolConcert = screen.getByText("School concert");
		const permissionSlip = screen.getByText("Permission slip");
		const undatedNote = screen.getByText("Undated note");

		expect(
			schoolConcert.compareDocumentPosition(permissionSlip) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		expect(
			permissionSlip.compareDocumentPosition(undatedNote) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	test("opens the shared drawer when an approved item is clicked", () => {
		const startAt = new Date("2026-04-07T19:00:00.000Z").getTime();
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-04-07T09:00:00.000Z"));
		items = [
			{
				_id: "item1" as Id<"items">,
				actionability: "action",
				type: "event",
				title: "School concert",
				summary: "Bring snacks",
				primaryDateAt: startAt,
				startAt,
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

		render(<ItemsList householdId={"household1" as Id<"households">} />);

		fireEvent.click(screen.getByRole("button", { name: /school concert/i }));

		expect(
			screen.getByText("Edit or dismiss this planning item."),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Save changes" }),
		).toBeInTheDocument();
	});

	test("opens the shared drawer in create mode from the upcoming section", () => {
		items = [];

		render(<ItemsList householdId={"household1" as Id<"households">} />);

		fireEvent.click(screen.getByRole("button", { name: "Create item" }));

		expect(screen.getByText("New item")).toBeInTheDocument();
		expect(
			screen.getByText("Create a planning item for your household."),
		).toBeInTheDocument();
	});
});
