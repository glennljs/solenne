import type { Id } from "@convex/_generated/dataModel";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { QuickCreateDraft } from "@/components/planning/quickCreateShared";
import { AssistantProposalCard } from "./AssistantProposalCard";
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
		}) => ({ status: "applied", resultItemIds: ["item1", "item2"] }),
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

const createItemsProposal: AssistantProposal = {
	_id: "p1" as Id<"assistantProposals">,
	householdId: "h1" as Id<"households">,
	kind: "createItems",
	payload: { drafts: [draft, { ...draft, title: "Book dentist" }] },
	expiresAt: Date.now() + 100_000,
};

describe("AssistantProposalCard", () => {
	beforeEach(() => {
		for (const spy of Object.values(spies)) spy.mockClear();
	});

	test("Confirm applies the proposal as-is", async () => {
		render(<AssistantProposalCard proposal={createItemsProposal} />);

		fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

		await waitFor(() => {
			expect(spies.confirm).toHaveBeenCalledTimes(1);
		});
		expect(spies.confirm.mock.calls[0][0]).toEqual({ proposalId: "p1" });
		expect(
			await screen.findByText(
				'Done — I added 2 items: "Pay fees" and "Book dentist".',
			),
		).toBeInTheDocument();
	});

	test("Reject dismisses the proposal", async () => {
		render(<AssistantProposalCard proposal={createItemsProposal} />);

		fireEvent.click(screen.getByRole("button", { name: "Reject" }));

		await waitFor(() => {
			expect(spies.reject).toHaveBeenCalledWith({ proposalId: "p1" });
		});
	});

	test("Edit can update any draft and threads the complete editedPayload into confirm", async () => {
		render(<AssistantProposalCard proposal={createItemsProposal} />);

		fireEvent.click(screen.getByRole("button", { name: "Edit" }));

		// Assert against the drawer's per-draft edit buttons (the card itself also
		// previews the titles, so a plain text query would match twice).
		expect(
			await screen.findByRole("button", { name: "Edit Pay fees" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Edit Book dentist" }),
		).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Edit Book dentist" }));

		// The shared form opens prefilled with the selected draft.
		const title = await screen.findByLabelText("Title");
		expect(title).toHaveValue("Book dentist");

		fireEvent.change(title, { target: { value: "Book dental checkup" } });
		fireEvent.click(screen.getByRole("button", { name: "Back to drafts" }));
		expect(await screen.findByText("Book dental checkup")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Confirm & add" }));

		await waitFor(() => {
			expect(spies.confirm).toHaveBeenCalledTimes(1);
		});
		const call = spies.confirm.mock.calls[0][0];
		expect(call.proposalId).toBe("p1");
		expect(call.editedPayload?.drafts).toHaveLength(2);
		expect(call.editedPayload?.drafts[0]?.title).toBe("Pay fees");
		expect(call.editedPayload?.drafts[1]?.title).toBe("Book dental checkup");
	});
});
