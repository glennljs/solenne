import { afterEach, describe, expect, test, vi } from "vitest";
import {
	getGlennEmail,
	getGlennFromAddress,
	getNoreplyEmail,
	getNoreplyFromAddress,
	getSupportEmail,
} from "./email_config";

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("email config", () => {
	test("derives sender and reply addresses from the three email env vars", () => {
		vi.stubEnv("GLENN_EMAIL", "founder@example.com");
		vi.stubEnv("NOREPLY_EMAIL", "noreply@example.com");
		vi.stubEnv("SUPPORT_EMAIL", "help@example.com");

		expect(getGlennEmail()).toBe("founder@example.com");
		expect(getGlennFromAddress()).toBe(
			"Glenn at Solenne <founder@example.com>",
		);
		expect(getNoreplyEmail()).toBe("noreply@example.com");
		expect(getNoreplyFromAddress()).toBe("Solenne <noreply@example.com>");
		expect(getSupportEmail()).toBe("help@example.com");
	});
});
