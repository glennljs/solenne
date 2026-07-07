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
	proposalTargetTitle,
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

	test("names the target item in single-item edit summaries", () => {
		const assign: AssistantProposal = {
			_id: "proposal_assign",
			householdId: "household_1",
			kind: "assign",
			payload: { itemId: "item_1", ownerUserId: "user_2" },
			diff: {
				before: { title: "Tennis lesson", ownerUserId: "user_1" },
				after: { title: "Tennis lesson", ownerUserId: "user_2" },
			},
			targetItemId: "item_1",
			expiresAt: 1,
		};
		expect(proposalTargetTitle(assign)).toBe("Tennis lesson");
		expect(proposalSummary(assign)).toBe('Assign "Tennis lesson"');
		// The unchanged title rides along in the diff but must not surface as a
		// changed-field row — only the owner actually changed.
		expect(
			proposalDiffRows(assign, (id) => (id === "user_2" ? "Jordan" : "Glenn")),
		).toEqual([
			{
				key: "ownerUserId",
				label: "Assigned to",
				before: "Glenn",
				after: "Jordan",
			},
		]);

		const unassign: AssistantProposal = {
			...assign,
			payload: { itemId: "item_1", ownerUserId: null },
			diff: {
				before: { title: "Tennis lesson", ownerUserId: "user_1" },
				after: { title: "Tennis lesson", ownerUserId: null },
			},
		};
		expect(proposalSummary(unassign)).toBe('Unassign "Tennis lesson"');

		const setStatus: AssistantProposal = {
			_id: "proposal_status",
			householdId: "household_1",
			kind: "setStatus",
			payload: { itemId: "item_1", status: "done" },
			diff: {
				before: { title: "Tennis lesson", status: "active" },
				after: { title: "Tennis lesson", status: "done" },
			},
			targetItemId: "item_1",
			expiresAt: 1,
		};
		expect(proposalSummary(setStatus)).toBe('Mark "Tennis lesson" as done');
		expect(proposalDiffRows(setStatus)).toEqual([]);

		const dismiss: AssistantProposal = {
			_id: "proposal_dismiss",
			householdId: "household_1",
			kind: "dismiss",
			payload: { itemId: "item_1" },
			diff: {
				before: { title: "Tennis lesson", status: "active" },
				after: { title: "Tennis lesson", status: "dismissed" },
			},
			targetItemId: "item_1",
			expiresAt: 1,
		};
		expect(proposalSummary(dismiss)).toBe('Dismiss "Tennis lesson"');

		const update: AssistantProposal = {
			_id: "proposal_update",
			householdId: "household_1",
			kind: "updateItem",
			payload: { itemId: "item_1", fields: { title: "Piano lesson" } },
			diff: {
				before: { title: "Tennis lesson" },
				after: { title: "Piano lesson" },
			},
			targetItemId: "item_1",
			expiresAt: 1,
		};
		expect(proposalSummary(update)).toBe('Update "Piano lesson"');
	});

	test("does not show a timing-mode change when a timed item normalizes allDay to false", () => {
		const proposal: AssistantProposal = {
			_id: "proposal_reschedule",
			householdId: "household_1",
			kind: "updateItem",
			payload: {
				itemId: "item_1",
				fields: {
					startAt: Date.parse("2026-06-12T19:00:00+08:00"),
					allDay: false,
				},
			},
			diff: {
				before: {
					title: "Dentist appointment",
					startAt: Date.parse("2026-06-11T19:00:00+08:00"),
					allDay: undefined,
				},
				after: {
					title: "Dentist appointment",
					startAt: Date.parse("2026-06-12T19:00:00+08:00"),
					allDay: false,
				},
			},
			targetItemId: "item_1",
			expiresAt: 1,
		};

		expect(proposalDiffRows(proposal)).toEqual([
			{
				key: "startAt",
				label: "Starts",
				before: "Thu, Jun 11, 7:00 PM",
				after: "Fri, Jun 12, 7:00 PM",
			},
		]);
	});

	test("falls back to generic edit copy when no title is recorded", () => {
		const legacyAssign: AssistantProposal = {
			_id: "proposal_legacy",
			householdId: "household_1",
			kind: "assign",
			payload: { itemId: "item_1", ownerUserId: "user_2" },
			diff: { before: { ownerUserId: "user_1" }, after: { ownerUserId: "user_2" } },
			targetItemId: "item_1",
			expiresAt: 1,
		};
		expect(proposalTargetTitle(legacyAssign)).toBeNull();
		expect(proposalSummary(legacyAssign)).toBe("Assign this item");
	});
});

describe("@solenne/planning recurrence", () => {
	const recurringForm = {
		...EMPTY_FORM,
		title: "Soccer practice",
		timingMode: "start" as const,
		startAt: "2026-07-07T16:00",
		recurrenceFrequency: "weekly" as const,
		recurrenceWeekdays: [2, 4],
	};

	test("builds a recurrence rule into the payload", () => {
		const payload = buildEditablePlanningPayload(recurringForm);
		expect(payload.recurrence).toEqual({
			frequency: "weekly",
			interval: 1,
			byWeekdays: [2, 4],
		});
	});

	test("payload recurrence is null when the item does not repeat", () => {
		const payload = buildEditablePlanningPayload({
			...EMPTY_FORM,
			title: "One-off",
		});
		expect(payload.recurrence).toBeNull();
	});

	test("includes end conditions in the payload", () => {
		expect(
			buildEditablePlanningPayload({
				...recurringForm,
				recurrenceEndMode: "onDate",
				recurrenceUntil: "2026-12-31",
			}).recurrence,
		).toMatchObject({ untilDate: "2026-12-31" });
		expect(
			buildEditablePlanningPayload({
				...recurringForm,
				recurrenceEndMode: "afterCount",
				recurrenceCount: "12",
			}).recurrence,
		).toMatchObject({ count: 12 });
	});

	test("validates interval, until date, and count", () => {
		expect(
			getPlanningFormValidationError({
				...recurringForm,
				recurrenceInterval: "0",
			}),
		).toMatchObject({ field: "recurrenceInterval" });
		expect(
			getPlanningFormValidationError({
				...recurringForm,
				recurrenceEndMode: "onDate",
				recurrenceUntil: "",
			}),
		).toMatchObject({ field: "recurrenceUntil" });
		expect(
			getPlanningFormValidationError({
				...recurringForm,
				recurrenceEndMode: "onDate",
				recurrenceUntil: "2026-07-01",
			}),
		).toMatchObject({ field: "recurrenceUntil" });
		expect(
			getPlanningFormValidationError({
				...recurringForm,
				recurrenceEndMode: "afterCount",
				recurrenceCount: "0",
			}),
		).toMatchObject({ field: "recurrenceCount" });
		expect(getPlanningFormValidationError(recurringForm)).toBeNull();
	});

	test("switching timing to none clears recurrence", () => {
		const cleared = setPlanningTimingMode(recurringForm, "none");
		expect(cleared.recurrenceFrequency).toBe("");
		expect(cleared.recurrenceWeekdays).toEqual([]);
	});

	test("formStatesMatch detects recurrence changes", () => {
		expect(formStatesMatch(recurringForm, { ...recurringForm })).toBe(true);
		expect(
			formStatesMatch(recurringForm, {
				...recurringForm,
				recurrenceWeekdays: [2],
			}),
		).toBe(false);
		expect(
			formStatesMatch(recurringForm, {
				...recurringForm,
				recurrenceEndMode: "afterCount",
				recurrenceCount: "3",
			}),
		).toBe(false);
	});

	test("createFormState prefills recurrence from a record", () => {
		const form = createFormState({
			title: "Piano lesson",
			itemType: "event",
			actionability: "action",
			startAt: Date.parse("2026-07-07T16:00:00+08:00"),
			recurrence: {
				frequency: "weekly",
				interval: 2,
				byWeekdays: [2],
				untilDate: "2026-12-31",
			},
		});
		expect(form.recurrenceFrequency).toBe("weekly");
		expect(form.recurrenceInterval).toBe("2");
		expect(form.recurrenceWeekdays).toEqual([2]);
		expect(form.recurrenceEndMode).toBe("onDate");
		expect(form.recurrenceUntil).toBe("2026-12-31");
	});
});
