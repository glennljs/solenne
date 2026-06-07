import { describe, expect, test } from "vitest";
import {
	EMPTY_FORM,
	buildEditablePlanningPayload,
	createFormState,
	formatInputValue,
	formStatesMatch,
	getPlanningFormValidationError,
	getPlanningTimingMode,
	parseInputValue,
	setPlanningTimingMode,
} from "./index";
import {
	type AssistantProposal,
	proposalAppliedAcknowledgement,
	proposalDiffRows,
	proposalKindLabel,
	proposalSummary,
} from "./assistant";

describe("@solenne/planning", () => {
	test("derives timing mode from existing item dates", () => {
		expect(getPlanningTimingMode({})).toBe("none");
		expect(getPlanningTimingMode({ dueAt: 1 })).toBe("due");
		expect(getPlanningTimingMode({ startAt: 1 })).toBe("start");
		expect(getPlanningTimingMode({ startAt: 1, endAt: 2 })).toBe("range");
	});

	test("preserves entered dates when switching timing modes", () => {
		const form = {
			...EMPTY_FORM,
			title: "Pack PE kit",
			timingMode: "start" as const,
			startAt: "2026-05-19T08:30",
		};

		const range = setPlanningTimingMode(form, "range");
		const due = setPlanningTimingMode(range, "due");

		expect(range).toMatchObject({
			timingMode: "range",
			startAt: "2026-05-19T08:30",
			endAt: "2026-05-19T08:30",
			dueAt: "",
		});
		expect(due).toMatchObject({
			timingMode: "due",
			startAt: "",
			endAt: "",
			dueAt: "2026-05-19T08:30",
		});
	});

	test("keeps the current form object when the timing mode is unchanged", () => {
		const form = {
			...EMPTY_FORM,
			title: "Pay camp deposit",
			timingMode: "due" as const,
			dueAt: "2026-05-19",
		};

		expect(setPlanningTimingMode(form, "due")).toBe(form);
	});

	test("clears date fields when switching back to no timing", () => {
		expect(
			setPlanningTimingMode(
				{
					...EMPTY_FORM,
					title: "Book dentist",
					timingMode: "range",
					allDay: true,
					startAt: "2026-05-19",
					endAt: "2026-05-20",
				},
				"none",
			),
		).toMatchObject({
			timingMode: "none",
			allDay: false,
			startAt: "",
			endAt: "",
			dueAt: "",
		});
	});

	test("formats and parses all-day and timed input values", () => {
		const timestamp = new Date(2026, 4, 19, 8, 5).getTime();

		expect(formatInputValue(undefined, false)).toBe("");
		expect(formatInputValue(timestamp, false)).toBe("2026-05-19T08:05");
		expect(formatInputValue(timestamp, true)).toBe("2026-05-19");
		expect(parseInputValue("", false)).toBeNull();
		expect(parseInputValue("not a date", false)).toBeNull();
		expect(parseInputValue("2026-05", true)).toBeNull();
		expect(parseInputValue("2026-05-19", true)).toBe(
			new Date(2026, 4, 19).getTime(),
		);
	});

	test("validates title and chronological range before building payloads", () => {
		expect(
			getPlanningFormValidationError({
				...EMPTY_FORM,
				title: " ",
			}),
		).toEqual({ field: "title", message: "Title is required." });

		expect(
			getPlanningFormValidationError({
				...EMPTY_FORM,
				title: "School concert",
				timingMode: "range",
				startAt: "2026-05-19T10:00",
				endAt: "2026-05-19T09:59",
			}),
		).toEqual({ field: "endAt", message: "End time must be after the start time." });
	});

	test("validates due, start, and all-day range requirements", () => {
		expect(
			getPlanningFormValidationError({
				...EMPTY_FORM,
				title: "Return library book",
				timingMode: "due",
			}),
		).toEqual({ field: "dueAt", message: "Due date is required." });
		expect(
			getPlanningFormValidationError({
				...EMPTY_FORM,
				title: "Piano recital",
				timingMode: "start",
			}),
		).toEqual({ field: "startAt", message: "Start date is required." });
		expect(
			getPlanningFormValidationError({
				...EMPTY_FORM,
				title: "Camp",
				timingMode: "range",
				allDay: true,
				startAt: "2026-05-20",
				endAt: "2026-05-19",
			}),
		).toEqual({
			field: "endAt",
			message: "End date must be on or after the start date.",
		});
		expect(
			getPlanningFormValidationError({
				...EMPTY_FORM,
				title: "Camp",
				timingMode: "range",
				startAt: "2026-05-19T09:00",
			}),
		).toEqual({ field: "endAt", message: "End date is required." });
	});

	test("builds normalized editable payloads for due-date tasks", () => {
		const payload = buildEditablePlanningPayload({
			...EMPTY_FORM,
			title: "  Return permission slip  ",
			summary: "  Send by Friday  ",
			location: "  School office  ",
			itemType: "form",
			ownerUserId: "user_123",
			timingMode: "due",
			allDay: true,
			dueAt: "2026-05-22",
		});

		expect(payload).toMatchObject({
			title: "Return permission slip",
			summary: "Send by Friday",
			location: "School office",
			itemType: "form",
			type: "form",
			actionability: "action",
			ownerUserId: "user_123",
			allDay: true,
			startAt: null,
			endAt: null,
		});
		expect(payload.dueAt).toBe(new Date(2026, 4, 22).getTime());
	});

	test("builds normalized payloads for untimed, start-only, and range items", () => {
		const untimed = buildEditablePlanningPayload({
			...EMPTY_FORM,
			title: "  Read newsletter  ",
			summary: " ",
			location: " ",
			actionability: "fyi",
		});
		const startOnly = buildEditablePlanningPayload({
			...EMPTY_FORM,
			title: "School tour",
			timingMode: "start",
			startAt: "2026-05-19T09:00",
		});
		const range = buildEditablePlanningPayload({
			...EMPTY_FORM,
			title: "Parent conference",
			timingMode: "range",
			startAt: "2026-05-19T09:00",
			endAt: "2026-05-19T09:20",
		});

		expect(untimed).toMatchObject({
			title: "Read newsletter",
			summary: null,
			location: null,
			actionability: "fyi",
			allDay: null,
			startAt: null,
			endAt: null,
			dueAt: null,
		});
		expect(startOnly).toMatchObject({
			startAt: new Date("2026-05-19T09:00").getTime(),
			endAt: null,
			dueAt: null,
		});
		expect(range).toMatchObject({
			startAt: new Date("2026-05-19T09:00").getTime(),
			endAt: new Date("2026-05-19T09:20").getTime(),
			dueAt: null,
		});
	});

	test("throws the same validation message that the UI shows before save", () => {
		expect(() => buildEditablePlanningPayload(EMPTY_FORM)).toThrow(
			"Title is required.",
		);
	});

	test("creates form state from existing range records", () => {
		expect(
			createFormState({
				title: "Class assembly",
				summary: "Parents invited",
				location: "Hall",
				itemType: "event",
				actionability: "fyi",
				ownerUserId: "user_123",
				allDay: false,
				startAt: new Date(2026, 4, 19, 9, 0).getTime(),
				endAt: new Date(2026, 4, 19, 10, 30).getTime(),
			}),
		).toMatchObject({
			title: "Class assembly",
			summary: "Parents invited",
			location: "Hall",
			itemType: "event",
			actionability: "fyi",
			ownerUserId: "user_123",
			timingMode: "range",
			startAt: "2026-05-19T09:00",
			endAt: "2026-05-19T10:30",
			dueAt: "",
		});
	});

	test("creates default form state for sparse existing records", () => {
		expect(
			createFormState({
				title: "Uniform reminder",
				itemType: "task",
				actionability: "action",
			}),
		).toMatchObject({
			title: "Uniform reminder",
			summary: "",
			location: "",
			ownerUserId: "",
			timingMode: "none",
			allDay: false,
			startAt: "",
			endAt: "",
			dueAt: "",
		});
	});

	test("compares form states by every saved field", () => {
		const base = {
			...EMPTY_FORM,
			title: "Submit health form",
			ownerUserId: "user_123",
		};

		expect(formStatesMatch(base, { ...base })).toBe(true);
		expect(formStatesMatch(base, { ...base, title: "Submit camp form" })).toBe(
			false,
		);
		expect(formStatesMatch(base, { ...base, ownerUserId: "" })).toBe(false);
	});

	test("formats bulk item action proposals", () => {
		const proposal: AssistantProposal = {
			_id: "proposal_bulk",
			householdId: "household_1",
			kind: "bulkItemAction",
			payload: {
				operation: "assign",
				itemIds: ["item_1", "item_2"],
				ownerUserId: "user_1",
				preview: [
					{ itemId: "item_1", title: "Buy eggs" },
					{ itemId: "item_2", title: "Take out recycling" },
				],
			},
			diff: {
				before: {
					items: [
						{ itemId: "item_1", title: "Buy eggs" },
						{ itemId: "item_2", title: "Take out recycling" },
					],
				},
				after: { operation: "assign", ownerUserId: "user_1" },
			},
			expiresAt: 1,
		};

		expect(proposalKindLabel(proposal.kind)).toBe("Update items");
		expect(proposalSummary(proposal)).toBe("Assign 2 items");
		expect(
			proposalDiffRows(proposal, (ownerUserId) =>
				ownerUserId === "user_1" ? "Alex" : null,
			),
		).toEqual([
			{
				key: "items",
				label: "Items",
				before: "Selected",
				after: '"Buy eggs" and "Take out recycling"',
			},
			{
				key: "ownerUserId",
				label: "Assigned to",
				before: "Mixed",
				after: "Alex",
			},
		]);
		expect(proposalAppliedAcknowledgement(proposal, 2)).toBe(
			"Done — I assigned 2 items.",
		);
	});

	test("formats restore proposals", () => {
		const proposal: AssistantProposal = {
			_id: "proposal_restore",
			householdId: "household_1",
			kind: "restoreItems",
			payload: {
				itemIds: ["item_1"],
				status: "active",
				preview: [{ itemId: "item_1", title: "Permission slip" }],
			},
			diff: {
				before: {
					items: [{ itemId: "item_1", title: "Permission slip" }],
					status: "dismissed",
				},
				after: { status: "active" },
			},
			expiresAt: 1,
		};

		expect(proposalKindLabel(proposal.kind)).toBe("Restore items");
		expect(proposalSummary(proposal)).toBe("Restore 1 item");
		expect(proposalDiffRows(proposal)).toEqual([
			{
				key: "items",
				label: "Items",
				before: "Dismissed",
				after: '"Permission slip"',
			},
			{
				key: "status",
				label: "Status",
				before: "Dismissed",
				after: "active (1 item)",
			},
		]);
		expect(proposalAppliedAcknowledgement(proposal, 1)).toBe(
			"Done — I restored 1 item.",
		);
	});
});
