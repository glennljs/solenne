import { getTelemetryPagePath } from "./authTelemetry";

describe("getTelemetryPagePath", () => {
	test("drops sensitive query params from auth routes", () => {
		expect(
			getTelemetryPagePath("/reset-password", {
				email: "parent@example.com",
				code: "123456",
				invite: "handoff-secret",
			}),
		).toBe("/reset-password");
		expect(
			getTelemetryPagePath("/verify-email", {
				email: "parent@example.com",
				code: "123456",
			}),
		).toBe("/verify-email");
	});

	test("preserves sorted non-auth route params", () => {
		expect(getTelemetryPagePath("/inbox", { z: 2, a: "mine" })).toBe(
			"/inbox?a=mine&z=2",
		);
	});
});
