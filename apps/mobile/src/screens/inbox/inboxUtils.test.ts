import { hasReceivedForwardedEmail } from "./inboxUtils";

describe("hasReceivedForwardedEmail", () => {
	test("uses the durable forwarding receipt timestamp instead of inbox rows", () => {
		expect(hasReceivedForwardedEmail({ lastReceivedAt: 1710000000000 })).toBe(
			true,
		);
		expect(hasReceivedForwardedEmail({ lastReceivedAt: 0 })).toBe(true);
		expect(hasReceivedForwardedEmail({})).toBe(false);
		expect(hasReceivedForwardedEmail(null)).toBe(false);
		expect(hasReceivedForwardedEmail(undefined)).toBe(false);
	});
});
