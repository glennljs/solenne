import { describe, expect, test, vi } from "vitest";

const posthogInitMock = vi.hoisted(() => vi.fn());

vi.mock("posthog-js", () => ({
	default: {
		init: posthogInitMock,
	},
}));

describe("initPostHog", () => {
	test("uses PostHog defaults for pageviews and keeps session replay enabled", async () => {
		const { initPostHog } = await import("./posthog");

		initPostHog("phc_test", "https://g.solenne.life", "https://us.posthog.com");

		expect(posthogInitMock).toHaveBeenCalledWith("phc_test", {
			api_host: "https://g.solenne.life",
			ui_host: "https://us.posthog.com",
			defaults: "2026-01-30",
			disable_session_recording: false,
			person_profiles: "identified_only",
			before_send: expect.any(Function),
			session_recording: {
				blockSelector: ".ph-no-capture",
				maskAllInputs: true,
			},
		});
	});
});
