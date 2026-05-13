import type { AnalyticsEvents } from "@solenne/analytics";
import { posthog } from "./posthog";

export function trackEvent<T extends keyof AnalyticsEvents>(
	name: T,
	properties?: AnalyticsEvents[T],
): void {
	if (typeof posthog.capture === "function") {
		posthog.capture(name, properties);
	}
}
