import type { Id } from "@convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import { InboxCapNotice } from "./InboxCapNotice";

const mockedApi = vi.hoisted(() => ({
	email_usage: { getHouseholdCappedEmailNotice: { name: "capNotice" } },
}));

const queryState = vi.hoisted(() => ({
	notice: undefined as
		| undefined
		| { period: string; cap: "unlimited" | number; cappedCount: number },
}));

vi.mock("@convex/_generated/api", () => ({ api: mockedApi }));
vi.mock("@/lib/convexQuery", () => ({
	useConvexQuery: () => queryState.notice,
}));
vi.mock("@tanstack/react-router", () => ({
	Link: ({ to, children }: { to: string; children: ReactNode }) => (
		<a href={to}>{children}</a>
	),
}));

const householdId = "household1" as Id<"households">;

describe("InboxCapNotice", () => {
	test("renders nothing while the query is loading", () => {
		queryState.notice = undefined;
		const { container } = render(<InboxCapNotice householdId={householdId} />);
		expect(container).toBeEmptyDOMElement();
	});

	test("renders nothing when no emails were capped this period", () => {
		queryState.notice = { period: "2026-06", cap: 250, cappedCount: 0 };
		const { container } = render(<InboxCapNotice householdId={householdId} />);
		expect(container).toBeEmptyDOMElement();
	});

	test("surfaces the capped count, the cap, and a link to manage the plan", () => {
		queryState.notice = { period: "2026-06", cap: 250, cappedCount: 3 };
		const { container } = render(
			<InboxCapNotice householdId={householdId} />,
		);

		expect(
			screen.getByText(/reached this month's email limit/i),
		).toBeInTheDocument();
		expect(container.textContent).toContain("(250/month)");
		expect(container.textContent).toContain("3 forwarded emails");
		expect(container.textContent).toContain("weren't processed");

		const link = screen.getByRole("link", { name: /manage your plan/i });
		expect(link).toHaveAttribute("href", "/settings");
	});

	test("uses singular copy for a single capped email", () => {
		queryState.notice = { period: "2026-06", cap: 250, cappedCount: 1 };
		const { container } = render(
			<InboxCapNotice householdId={householdId} />,
		);
		expect(container.textContent).toContain("1 forwarded email ");
		expect(container.textContent).toContain("wasn't processed");
	});
});
