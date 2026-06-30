import type { Id } from "@convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import { InboxReadOnlyNotice } from "./InboxReadOnlyNotice";

const mockedApi = vi.hoisted(() => ({
	households: { getCurrentHousehold: { name: "getCurrentHousehold" } },
	billing: { getAccess: { name: "getAccess" } },
	ingestion: { getWithheldEmailCount: { name: "getWithheldEmailCount" } },
}));

const queryState = vi.hoisted(() => ({
	household: { _id: "household1" } as
		| { _id: Id<"households"> }
		| null
		| undefined,
	access: undefined as
		| undefined
		| { enforced: boolean; entitlementActive: boolean; status?: string },
	withheldCount: undefined as number | undefined,
}));

const trackEvent = vi.hoisted(() => vi.fn());

vi.mock("@convex/_generated/api", () => ({ api: mockedApi }));
vi.mock("@/lib/convexQuery", () => ({
	// Dispatch on the query reference so each of the three queries the component
	// issues resolves to its own mocked value.
	useConvexQuery: (query: { name: string }) => {
		if (query === mockedApi.households.getCurrentHousehold)
			return queryState.household;
		if (query === mockedApi.ingestion.getWithheldEmailCount)
			return queryState.withheldCount;
		return queryState.access;
	},
}));
vi.mock("@/lib/analytics", () => ({ trackEvent }));
vi.mock("@tanstack/react-router", () => ({
	Link: ({ to, children }: { to: string; children: ReactNode }) => (
		<a href={to}>{children}</a>
	),
}));

describe("InboxReadOnlyNotice", () => {
	test("renders nothing while access is loading", () => {
		queryState.access = undefined;
		queryState.withheldCount = undefined;
		const { container } = render(<InboxReadOnlyNotice />);
		expect(container).toBeEmptyDOMElement();
	});

	test("renders nothing when the household is entitled", () => {
		queryState.access = { enforced: true, entitlementActive: true };
		const { container } = render(<InboxReadOnlyNotice />);
		expect(container).toBeEmptyDOMElement();
	});

	test("renders nothing while billing enforcement is dark", () => {
		queryState.access = { enforced: false, entitlementActive: false };
		const { container } = render(<InboxReadOnlyNotice />);
		expect(container).toBeEmptyDOMElement();
	});

	test("offers the free trial for a household that never trialed", () => {
		queryState.access = {
			enforced: true,
			entitlementActive: false,
			status: "none",
		};
		queryState.withheldCount = 0;
		render(<InboxReadOnlyNotice />);

		expect(screen.getByText(/read-only mode/i)).toBeInTheDocument();
		expect(
			screen.getByText(/start your 14-day free trial/i),
		).toBeInTheDocument();
		const link = screen.getByRole("link", { name: /start free trial/i });
		expect(link).toHaveAttribute("href", "/settings");
	});

	test("offers resubscription for a lapsed household instead of a trial", () => {
		queryState.access = {
			enforced: true,
			entitlementActive: false,
			status: "expired",
		};
		queryState.withheldCount = 0;
		render(<InboxReadOnlyNotice />);

		expect(screen.getByText(/read-only mode/i)).toBeInTheDocument();
		expect(screen.queryByText(/free trial/i)).not.toBeInTheDocument();
		const link = screen.getByRole("link", { name: /resubscribe/i });
		expect(link).toHaveAttribute("href", "/settings");
	});

	test("leads with the waiting count when emails are held", () => {
		queryState.access = {
			enforced: true,
			entitlementActive: false,
			status: "none",
		};
		queryState.withheldCount = 12;
		render(<InboxReadOnlyNotice />);

		expect(
			screen.getByText(/12 emails are waiting to be processed/i),
		).toBeInTheDocument();
		expect(screen.queryByText(/read-only mode/i)).not.toBeInTheDocument();
		const link = screen.getByRole("link", { name: /start free trial/i });
		expect(link).toHaveAttribute("href", "/settings");
	});
});
