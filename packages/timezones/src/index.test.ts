import { describe, expect, it } from "vitest";

import { formatTimezoneLabel, TIMEZONES } from "./index";

describe("timezones", () => {
	it("uses data-backed current GMT offsets", () => {
		expect(formatTimezoneLabel("UTC")).toBe("UTC (GMT+00:00)");
		expect(formatTimezoneLabel("Africa/Addis_Ababa")).toBe(
			"Addis Ababa (GMT+03:00)",
		);
		expect(formatTimezoneLabel("Africa/Cairo")).toBe("Cairo (GMT+03:00)");
		expect(formatTimezoneLabel("Asia/Singapore")).toBe(
			"Singapore (GMT+08:00)",
		);
		expect(formatTimezoneLabel("America/New_York")).toMatch(
			/^New York \(GMT-0[45]:00\)$/,
		);
	});

	it("exposes canonical timezone names", () => {
		expect(TIMEZONES).toContain("UTC");
		expect(TIMEZONES).toContain("Africa/Addis_Ababa");
		expect(TIMEZONES).toContain("Africa/Bujumbura");
		expect(TIMEZONES).toContain("Africa/Asmara");
		expect(TIMEZONES).not.toContain("Africa/Asmera");
		expect(TIMEZONES).not.toContain("Africa/Bujumbashi");
	});

	it("keeps legacy stored timezone labels readable", () => {
		expect(formatTimezoneLabel("Africa/Asmera")).toBe("Asmera (GMT+03:00)");
		expect(formatTimezoneLabel("Africa/Bujumbashi")).toBe(
			"Bujumbashi (GMT+02:00)",
		);
	});

	it("falls back to the place name for unknown timezone identifiers", () => {
		expect(formatTimezoneLabel("Mars/Olympus_Mons")).toBe("Olympus Mons");
	});
});
