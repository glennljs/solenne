import { posthog } from "./posthog";

type AnalyticsEvents = {
	user_signed_in: Record<string, never>;
	user_signed_up: Record<string, never>;
	user_signed_out: Record<string, never>;
	household_created: { householdId: string };
	invite_sent: { householdId: string };
	invite_accepted: { householdId: string };
	page_viewed: { path: string; title?: string };
};

export function trackEvent<T extends keyof AnalyticsEvents>(
	name: T,
	properties?: AnalyticsEvents[T],
): void {
	posthog.capture(name, properties);
}
