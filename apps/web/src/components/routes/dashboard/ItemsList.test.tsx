import type { Id } from "@convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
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

vi.mock("convex/react", () => ({
	useQuery: () => items,
}));

describe("ItemsList", () => {
	beforeEach(() => {
		items = undefined;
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
});
