import type { Id } from "@convex/_generated/dataModel";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { EMPTY_FORM } from "./planningItemDrawerShared";
import { QuickCreateCreateBody } from "./QuickCreateCreateBody";
import { draftToFormState, type QuickCreateDraft } from "./quickCreateShared";

const mockedApi = vi.hoisted(() => ({
	quickcreate: { parse: { name: "parse" } },
	items: {
		create: { name: "create" },
		createFromAssistant: { name: "createFromAssistant" },
	},
	household_members: { getMembersWithUsers: { name: "members" } },
}));

const spies = vi.hoisted(() => ({
	parse: vi.fn(),
	create: vi.fn(async (_args: Record<string, unknown>) => ({
		itemId: "item-manual",
	})),
	createFromAssistant: vi.fn(async (_args: Record<string, unknown>) => ({
		itemId: "item-ai",
	})),
}));

const queryState = vi.hoisted(() => ({
	members: [] as Array<{
		member: { userId: string; status: "active" | "inactive" };
		user: { _id: string; name?: string; email?: string };
	}>,
}));

vi.mock("@convex/_generated/api", () => ({ api: mockedApi }));

vi.mock("convex/react", () => ({
	useAction: (fn: { name: string }) =>
		fn.name === "parse" ? spies.parse : async () => undefined,
	useMutation: (fn: { name: string }) => {
		if (fn.name === "create") return spies.create;
		if (fn.name === "createFromAssistant") return spies.createFromAssistant;
		return async () => undefined;
	},
}));

vi.mock("@/lib/convexQuery", () => ({
	useConvexQuery: () => queryState.members,
}));

vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("@/lib/logger", () => ({ log: { error: vi.fn() } }));
vi.mock("@/components/billing/usePlanningWriteGate", () => ({
	usePlanningWriteGate: () => ({
		prompt: null,
		ensureCanWrite: () => true,
		handleWriteError: () => false,
		showPrompt: vi.fn(),
		closePrompt: vi.fn(),
		openBilling: vi.fn(),
	}),
}));

const householdId = "household1" as Id<"households">;
const memberUserId = "user-jordan" as Id<"users">;
const member = {
	member: { userId: memberUserId, status: "active" as const },
	user: { _id: memberUserId, name: "Jordan Lee" },
};

const draft = (
	overrides: Partial<QuickCreateDraft> = {},
): QuickCreateDraft => ({
	actionability: "action",
	type: "task",
	title: "Pay school fees",
	summary: null,
	location: null,
	dueAt: null,
	startAt: null,
	endAt: null,
	allDay: null,
	confidenceScore: 0.9,
	requiresReview: false,
	ambiguousTimingText: null,
	evidenceText: null,
	...overrides,
});

const renderBody = (onClose = vi.fn()) =>
	render(
		<QuickCreateCreateBody
			householdId={householdId}
			source="inbox"
			initialForm={EMPTY_FORM}
			onClose={onClose}
		/>,
	);

const parseText = () => {
	fireEvent.change(screen.getByLabelText("Describe it"), {
		target: { value: "pay school fees friday" },
	});
	fireEvent.click(screen.getByRole("button", { name: /Create from text/ }));
};

describe("QuickCreateCreateBody", () => {
	beforeEach(() => {
		queryState.members = [];
		for (const spy of Object.values(spies)) spy.mockClear();
	});

	test("a single draft drops into the form and confirms via createFromAssistant", async () => {
		queryState.members = [member];
		spies.parse.mockResolvedValueOnce({
			status: "ok",
			drafts: [draft({ title: "Pay school fees" })],
			needsClarification: null,
		});
		const onClose = vi.fn();
		renderBody(onClose);

		parseText();

		await waitFor(() => {
			expect(screen.getByLabelText("Title")).toHaveValue("Pay school fees");
		});

		fireEvent.click(screen.getByRole("button", { name: /Jordan/ }));
		fireEvent.click(screen.getByRole("button", { name: "Create item" }));

		await waitFor(() => {
			expect(spies.createFromAssistant).toHaveBeenCalledTimes(1);
		});
		expect(spies.createFromAssistant.mock.calls[0][0]).toMatchObject({
			householdId,
			title: "Pay school fees",
			type: "task",
			ownerUserId: memberUserId,
			confidenceScore: 0.9,
			requiresReview: false,
		});
		expect(spies.create).not.toHaveBeenCalled();
		expect(onClose).toHaveBeenCalledWith();
	});

	test("two or more drafts render a list with Add all that creates each", async () => {
		queryState.members = [member];
		spies.parse.mockResolvedValueOnce({
			status: "ok",
			drafts: [
				draft({ title: "Pay school fees" }),
				draft({ title: "Book dentist", type: "event" }),
			],
			needsClarification: null,
		});
		renderBody();

		parseText();

		await waitFor(() => {
			expect(screen.getByText("Pay school fees")).toBeInTheDocument();
		});
		expect(screen.getByText("Book dentist")).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole("button", { name: "Edit Pay school fees" }),
		);
		const title = await screen.findByLabelText("Title");
		fireEvent.change(title, { target: { value: "Pay school fees online" } });
		fireEvent.click(screen.getByRole("button", { name: /Jordan/ }));
		fireEvent.click(screen.getByRole("button", { name: "Back to drafts" }));

		await waitFor(() => {
			expect(screen.getByText("Pay school fees online")).toBeInTheDocument();
		});
		expect(screen.getByText("Book dentist")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: /Add all \(2\)/ }));

		await waitFor(() => {
			expect(spies.createFromAssistant).toHaveBeenCalledTimes(2);
		});
		expect(spies.createFromAssistant.mock.calls[0][0]).toMatchObject({
			title: "Pay school fees online",
			ownerUserId: memberUserId,
		});
		expect(spies.createFromAssistant.mock.calls[1][0]).toMatchObject({
			title: "Book dentist",
			ownerUserId: null,
		});
	});

	test("manual create includes a selected assignee", async () => {
		queryState.members = [member];
		renderBody();

		fireEvent.change(screen.getByLabelText("Title"), {
			target: { value: "Pack snacks" },
		});
		fireEvent.click(screen.getByRole("button", { name: /Jordan/ }));
		fireEvent.click(screen.getByRole("button", { name: "Create item" }));

		await waitFor(() => {
			expect(spies.create).toHaveBeenCalledTimes(1);
		});
		expect(spies.create.mock.calls[0][0]).toMatchObject({
			householdId,
			title: "Pack snacks",
			ownerUserId: memberUserId,
		});
	});

	test("manual create preselects the sole member and can explicitly unassign", async () => {
		queryState.members = [member];
		renderBody();

		await waitFor(() => {
			expect(screen.getByRole("button", { name: /Jordan/ })).toHaveClass(
				"bg-sage",
			);
		});

		fireEvent.click(screen.getByRole("button", { name: "Unassigned" }));
		fireEvent.change(screen.getByLabelText("Title"), {
			target: { value: "Pack snacks" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Create item" }));

		await waitFor(() => {
			expect(spies.create).toHaveBeenCalledTimes(1);
		});
		expect(spies.create.mock.calls[0][0]).toMatchObject({
			householdId,
			title: "Pack snacks",
			ownerUserId: null,
			allowUnassigned: true,
		});
	});

	test("needsClarification shows an inline prompt and preserves the typed text", async () => {
		spies.parse.mockResolvedValueOnce({
			status: "ok",
			drafts: [],
			needsClarification: "When should this be due?",
		});
		renderBody();

		parseText();

		await waitFor(() => {
			expect(screen.getByText("When should this be due?")).toBeInTheDocument();
		});
		// Text is preserved for an in-place re-parse.
		expect(screen.getByLabelText("Describe it")).toHaveValue(
			"pay school fees friday",
		);
	});

	test("capped keeps the manual form usable", async () => {
		spies.parse.mockResolvedValueOnce({
			status: "capped",
			meter: { remainingUnits: 0 },
		});
		renderBody();

		parseText();

		await waitFor(() => {
			expect(screen.getByText(/used your AI quota/i)).toBeInTheDocument();
		});

		fireEvent.change(screen.getByLabelText("Title"), {
			target: { value: "Manual task" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Create item" }));

		await waitFor(() => {
			expect(spies.create).toHaveBeenCalledTimes(1);
		});
		expect(spies.create.mock.calls[0][0]).toMatchObject({
			householdId,
			title: "Manual task",
		});
		expect(spies.createFromAssistant).not.toHaveBeenCalled();
	});

	test("a parse error keeps the manual form usable", async () => {
		spies.parse.mockRejectedValueOnce(new Error("boom"));
		renderBody();

		parseText();

		await waitFor(() => {
			expect(screen.getByText(/Couldn't read that/i)).toBeInTheDocument();
		});
		expect(screen.getByLabelText("Title")).toBeInTheDocument();
	});
});

describe("draftToFormState", () => {
	// Regression pin: a form seeded without the draft's recurrence would emit
	// recurrence: null on save and silently wipe the rule from the draft.
	test("prefills recurrence fields from a recurring draft", () => {
		const form = draftToFormState(
			draft({
				startAt: Date.parse("2026-07-09T21:00:00+08:00"),
				allDay: false,
				recurrence: { frequency: "weekly", interval: 1, byWeekdays: [4] },
			}),
		);

		expect(form.recurrenceFrequency).toBe("weekly");
		expect(form.recurrenceInterval).toBe("");
		expect(form.recurrenceWeekdays).toEqual([4]);
		expect(form.recurrenceEndMode).toBe("never");
	});
});
