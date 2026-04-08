import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ForwardingEmailRow } from "./ForwardingEmailRow";

const navigateMock = vi.fn();

vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => navigateMock,
}));

describe("ForwardingEmailRow", () => {
	beforeEach(() => {
		navigateMock.mockReset();
	});

	test("opens the forwarding setup step from settings", async () => {
		render(
			<ForwardingEmailRow
				forwardingInbox={{
					status: "active",
					sourceId: "source_1" as never,
					forwardingAddress: "oak-house@inbox.solenne.life",
				}}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Open setup" }));

		await waitFor(() => {
			expect(navigateMock).toHaveBeenCalledWith({
				to: "/onboarding",
				search: {
					step: "forwarding-filter",
					tab: undefined,
					invite: undefined,
					inviteStatus: undefined,
				},
			});
		});
	});
});
