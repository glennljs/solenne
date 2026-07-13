import type { Id } from "@convex/_generated/dataModel";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { QuickCreateDraft } from "@/components/planning/quickCreateShared";
import { AssistantProposalGroup } from "./AssistantProposalGroup";
import type { AssistantProposal } from "./askShared";

const mockedApi = vi.hoisted(() => ({
	assistant: {
		confirmProposal: { name: "confirmProposal" },
		rejectProposal: { name: "rejectProposal" },
	},
	household_members: { getMembersWithUsers: { name: "members" } },
}));

const spies = vi.hoisted(() => ({
	confirm: vi.fn(
		async (_args: {
			proposalId: string;
			editedPayload?: { drafts: Array<{ title: string }> };
		}) => ({ status: "applied", resultItemIds: ["item1"] }),
	),
	reject: vi.fn(async (_args: { proposalId: string }) => ({
		status: "rejected",
	})),
}));

vi.mock("@convex/_generated/api", () => ({ api: mockedApi }));

vi.mock("convex/react", () => ({
	useMutation: (fn: { name: string }) => {
		if (fn.name === "confirmProposal") return spies.confirm;
		if (fn.name === "rejectProposal") return spies.reject;
		return async () => undefined;
	},
}));

vi.mock("@/lib/logger", () => ({ log: { error: vi.fn() } }));
vi.mock("@/lib/convexQuery", () => ({
	useConvexQuery: () => [],
}));
vi.mock("@/components/billing/usePlanningWriteGate", () => ({
	usePlanningWriteGate: () => ({
		prompt: null,
		ensureCanWrite: () => true,
		handleWriteError: () => false,
		closePrompt: vi.fn(),
		openBilling: vi.fn(),
	}),
}));

const draft: QuickCreateDraft = {
	actionability: "action",
	type: "task",
	title: "Pay fees",
	summary: null,
	location: null,
	dueAt: null,
	startAt: null,
	endAt: null,
	allDay: null,
	confidenceScore: 0.8,
	requiresReview: false,
	ambiguousTimingText: null,
	evidenceText: null,
};

const createProposal: AssistantProposal = {
	_id: "p1" as Id<"assistantProposals">,
	householdId: "h1" as Id<"households">,
	kind: "createItems",
	payload: { drafts: [{ ...draft, title: "Pay fees" }] },
	expiresAt: Date.now() + 100_000,
};

const updateProposal: AssistantProposal = {
	_id: "p2" as Id<"assistantProposals">,
	householdId: "h1" as Id<"households">,
	kind: "updateItem",
	payload: { itemId: "i9", fields: { title: "Dentist Friday" } },
	diff: { before: { title: "Dentist" }, after: { title: "Dentist Friday" } },
	expiresAt: Date.now() + 100_000,
};

const proposals = [createProposal, updateProposal];

describe("AssistantProposalGroup", () => {
	beforeEach(() => {
		for (const spy of Object.values(spies)) spy.mockClear();
	});

	test("renders all pending proposals inside one card", () => {
		render(
			<AssistantProposalGroup
				proposals={proposals}
				householdId={"h1" as Id<"households">}
			/>,
		);

		expect(screen.getByText("2 changes to review")).toBeInTheDocument();
		expect(screen.getByText('Add "Pay fees"')).toBeInTheDocument();
		expect(screen.getByText('Update "Dentist Friday"')).toBeInTheDocument();
	});

	test("confirming one row applies only that proposal", async () => {
		render(
			<AssistantProposalGroup
				proposals={proposals}
				householdId={"h1" as Id<"households">}
			/>,
		);

		fireEvent.click(
			screen.getByRole("button", { name: 'Confirm Update "Dentist Friday"' }),
		);

		await waitFor(() => {
			expect(spies.confirm).toHaveBeenCalledTimes(1);
		});
		expect(spies.confirm.mock.calls[0][0]).toEqual({ proposalId: "p2" });
	});

	test("rejecting one row dismisses only that proposal", async () => {
		render(
			<AssistantProposalGroup
				proposals={proposals}
				householdId={"h1" as Id<"households">}
			/>,
		);

		fireEvent.click(
			screen.getByRole("button", { name: 'Reject Add "Pay fees"' }),
		);

		await waitFor(() => {
			expect(spies.reject).toHaveBeenCalledWith({ proposalId: "p1" });
		});
	});

	test("Confirm all applies every proposal in the batch", async () => {
		render(
			<AssistantProposalGroup
				proposals={proposals}
				householdId={"h1" as Id<"households">}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Confirm all" }));

		await waitFor(() => {
			expect(spies.confirm).toHaveBeenCalledTimes(2);
		});
		expect(spies.confirm.mock.calls.map((call) => call[0].proposalId)).toEqual([
			"p1",
			"p2",
		]);
	});

	test("Reject all dismisses every proposal in the batch", async () => {
		render(
			<AssistantProposalGroup
				proposals={proposals}
				householdId={"h1" as Id<"households">}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Reject all" }));

		await waitFor(() => {
			expect(spies.reject).toHaveBeenCalledTimes(2);
		});
		expect(spies.reject.mock.calls.map((call) => call[0].proposalId)).toEqual([
			"p1",
			"p2",
		]);
	});

	test("Edit opens the drawer for a createItems row and threads editedPayload", async () => {
		render(
			<AssistantProposalGroup
				proposals={proposals}
				householdId={"h1" as Id<"households">}
			/>,
		);

		fireEvent.click(
			screen.getByRole("button", { name: 'Edit Add "Pay fees"' }),
		);

		expect(
			await screen.findByRole("button", { name: "Edit Pay fees" }),
		).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Confirm & add" }));

		await waitFor(() => {
			expect(spies.confirm).toHaveBeenCalledTimes(1);
		});
		const call = spies.confirm.mock.calls[0][0];
		expect(call.proposalId).toBe("p1");
		expect(call.editedPayload?.drafts).toHaveLength(1);
		expect(call.editedPayload?.drafts[0]?.title).toBe("Pay fees");
	});
});
