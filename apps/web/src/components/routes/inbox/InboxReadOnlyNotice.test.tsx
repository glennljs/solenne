import type { Id } from "@convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import { InboxReadOnlyNotice } from "./InboxReadOnlyNotice";

const mockedApi = vi.hoisted(() => ({
	billing: { getAccess: { name: "getAccess" } },
}));

const queryState = vi.hoisted(() => ({
	access: undefined as
		| undefined
		| { enforced: boolean; entitlementActive: boolean; status?: string },
}));

const trackEvent = vi.hoisted(() => vi.fn());

vi.mock("@convex/_generated/api", () => ({ api: mockedApi }));
vi.mock("@/lib/convexQuery", () => ({
	useConvexQuery: () => queryState.access,
}));
vi.mock("@/lib/analytics", () => ({ trackEvent }));
vi.mock("@tanstack/react-router", () => ({
	Link: ({ to, children }: { to: string; children: ReactNode }) => (
		<a href={to}>{children}</a>
	),
}));

const householdId = "household1" as Id<"households">;

describe("InboxReadOnlyNotice", () => {
	test("renders nothing while access is loading", () => {
		queryState.access = undefined;
		const { container } = render(
			<InboxReadOnlyNotice householdId={householdId} />,
		);
		expect(container).toBeEmptyDOMElement();
	});

	test("renders nothing when the household is entitled", () => {
		queryState.access = { enforced: true, entitlementActive: true };
		const { container } = render(
			<InboxReadOnlyNotice householdId={householdId} />,
		);
		expect(container).toBeEmptyDOMElement();
	});

	test("renders nothing while billing enforcement is dark", () => {
		queryState.access = { enforced: false, entitlementActive: false };
		const { container } = render(
			<InboxReadOnlyNotice householdId={householdId} />,
		);
		expect(container).toBeEmptyDOMElement();
	});

	test("offers the free trial for a household that never trialed", () => {
		queryState.access = {
			enforced: true,
			entitlementActive: false,
			status: "none",
		};
		render(<InboxReadOnlyNotice householdId={householdId} />);

		expect(screen.getByText(/read-only mode/i)).toBeInTheDocument();
		expect(screen.getByText(/start your 14-day free trial/i)).toBeInTheDocument();
		const link = screen.getByRole("link", { name: /start free trial/i });
		expect(link).toHaveAttribute("href", "/settings");
	});

	test("offers resubscription for a lapsed household instead of a trial", () => {
		queryState.access = {
			enforced: true,
			entitlementActive: false,
			status: "expired",
		};
		render(<InboxReadOnlyNotice householdId={householdId} />);

		expect(screen.getByText(/read-only mode/i)).toBeInTheDocument();
		expect(screen.queryByText(/free trial/i)).not.toBeInTheDocument();
		const link = screen.getByRole("link", { name: /resubscribe/i });
		expect(link).toHaveAttribute("href", "/settings");
	});
});
