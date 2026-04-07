import { posthog } from "./posthog";

type AnalyticsEvents = {
	user_signed_in: Record<string, never>;
	user_signed_up: Record<string, never>;
	user_signed_out: Record<string, never>;
	household_created: { householdId: string };
	household_name_updated: Record<string, never>;
	invite_sent: { householdId: string };
	invite_accepted: { householdId: string };
	forwarding_filter_onboarding_viewed: Record<string, never>;
	forwarding_filter_address_copied: Record<string, never>;
	forwarding_filter_verification_surfaced: Record<string, never>;
	forwarding_filter_onboarding_confirmed: Record<string, never>;
	forwarding_filter_onboarding_skipped: Record<string, never>;
	member_removed: { householdId: string };
	profile_updated: Record<string, never>;
	account_deleted: Record<string, never>;
	settings_viewed: Record<string, never>;
	page_viewed: { path: string; title?: string };
};

export function trackEvent<T extends keyof AnalyticsEvents>(
	name: T,
	properties?: AnalyticsEvents[T],
): void {
	posthog.capture(name, properties);
}
