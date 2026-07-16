import {
	getNotificationsChecklistStep,
	hasReceivedForwardedEmail,
} from "./inboxUtils";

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

describe("getNotificationsChecklistStep", () => {
	test("targets only the v2 onboarding cohort", () => {
		expect(
			getNotificationsChecklistStep({ mobileOnboardingCohort: "v2" }),
		).toEqual({ done: false });
		expect(
			getNotificationsChecklistStep({ mobileOnboardingCohort: "v1" }),
		).toBeUndefined();
		expect(getNotificationsChecklistStep({})).toBeUndefined();
		expect(getNotificationsChecklistStep(null)).toBeUndefined();
		expect(getNotificationsChecklistStep(undefined)).toBeUndefined();
	});

	test("marks the step done once the OS prompt was answered either way", () => {
		expect(
			getNotificationsChecklistStep({
				mobileOnboardingCohort: "v2",
				mobilePushPromptedAt: 1710000000000,
			}),
		).toEqual({ done: true });
		expect(
			getNotificationsChecklistStep({
				mobileOnboardingCohort: "v2",
				mobilePushPromptedAt: 0,
			}),
		).toEqual({ done: true });
	});
});
