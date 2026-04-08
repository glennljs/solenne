import { beforeEach, describe, expect, test, vi } from "vitest";

const captureExceptionMock = vi.hoisted(() => vi.fn());

vi.mock("./posthog", () => ({
	posthog: {
		captureException: captureExceptionMock,
	},
}));

describe("log.error", () => {
	beforeEach(() => {
		vi.resetModules();
		vi.unstubAllEnvs();
		captureExceptionMock.mockReset();
	});

	test("sends a sanitized payload to PostHog in production", async () => {
		vi.stubEnv("PROD", true);
		const consoleErrorSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => undefined);
		const { log } = await import("./logger");

		log.error("Uncaught React error", {
			error: "Database password reset failed for alex@example.com",
			message: "component blew up while rendering",
			stack: "Error: secret stack\n at App",
			componentStack: "\n at MyComponent",
			nested: {
				errorMessage: "token abc",
				ok: "safe",
			},
		});

		expect(consoleErrorSpy).toHaveBeenCalledWith(
			"[ERROR] Uncaught React error",
			expect.objectContaining({
				componentStack: expect.stringContaining("MyComponent"),
			}),
		);

		expect(captureExceptionMock).toHaveBeenCalledTimes(1);
		const [exception, payload] = captureExceptionMock.mock.calls[0];

		expect(exception).toBeInstanceOf(Error);
		expect((exception as Error).message).toBe("UNCAUGHT_REACT_ERROR");
		expect(payload).toEqual({
			extra: {
				code: "UNCAUGHT_REACT_ERROR",
				context: {
					error: "[redacted]",
					message: "[redacted]",
					stack: "[redacted]",
					componentStack: "[redacted]",
					nested: {
						errorMessage: "[redacted]",
						ok: "safe",
					},
				},
			},
		});

		consoleErrorSpy.mockRestore();
	});

	test("does not send anything to PostHog outside production", async () => {
		vi.stubEnv("PROD", false);
		const consoleErrorSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => undefined);
		const { log } = await import("./logger");

		log.error("Sign out failed", { error: "boom" });

		expect(captureExceptionMock).not.toHaveBeenCalled();
		expect(consoleErrorSpy).toHaveBeenCalledWith("[ERROR] Sign out failed", {
			error: "boom",
		});

		consoleErrorSpy.mockRestore();
	});
});
