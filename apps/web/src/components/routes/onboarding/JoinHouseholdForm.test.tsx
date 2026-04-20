import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { JoinHouseholdForm } from "./JoinHouseholdForm";

const navigateMock = vi.fn();
const acceptInviteMock = vi.fn();

let inviteInfo:
	| {
			status: "accepted" | "expired" | "missing" | "pending" | "revoked";
			householdName?: string;
			inviterName?: string;
			role?: "owner" | "member";
			expiresAt?: number;
	  }
	| undefined;

vi.mock("convex/react", () => ({
	useMutation: () => acceptInviteMock,
}));

vi.mock("@/lib/convexQuery", () => ({
	useConvexQuery: () => inviteInfo,
}));

vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => navigateMock,
}));

vi.mock("posthog-js", () => ({
	default: {
		capture: vi.fn(),
	},
}));

describe("JoinHouseholdForm", () => {
	beforeEach(() => {
		inviteInfo = undefined;
		acceptInviteMock.mockReset();
		navigateMock.mockReset();
	});

	test("shows invite preview details when a pending invite is loaded", () => {
		inviteInfo = {
			status: "pending",
			householdName: "Oak House",
			inviterName: "Alex Owner",
			role: "member",
			expiresAt: 1_711_197_511_111,
		};

		render(<JoinHouseholdForm initialInviteHandoffId="handoff_123" />);

		expect(screen.getByText("Join Oak House")).toBeInTheDocument();
		expect(screen.getByText("Alex Owner")).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Join household" }),
		).toBeEnabled();
	});

	test("surfaces expired invite state before submit", () => {
		inviteInfo = {
			status: "expired",
			householdName: "Oak House",
			inviterName: "Alex Owner",
			role: "member",
		};

		render(<JoinHouseholdForm initialInviteHandoffId="handoff_123" />);

		expect(
			screen.getByText(
				"This invite has expired. Ask the household owner to send a new one.",
			),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Join household" }),
		).toBeDisabled();
	});

	test("guides users back to email invites when no invite context is present", () => {
		render(<JoinHouseholdForm />);

		expect(screen.getByText("Join from your invite email")).toBeInTheDocument();
		expect(
			screen.getByText(
				"Ask a household owner to send you a fresh invite email. Manual token entry is no longer supported.",
			),
		).toBeInTheDocument();
	});
});
