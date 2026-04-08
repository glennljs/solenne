import { describe, expect, test } from "vitest";
import { normalizeEmailAddress } from "./lib/email_addresses";

describe("normalizeEmailAddress", () => {
	test("trims and lowercases email addresses", () => {
		expect(normalizeEmailAddress("  Parent.Name+School@Example.COM  ")).toBe(
			"parent.name+school@example.com",
		);
	});

	test("does not apply provider-specific rewriting", () => {
		expect(normalizeEmailAddress("First.Last+label@gmail.com")).toBe(
			"first.last+label@gmail.com",
		);
	});
});
