import { PostHog } from "posthog-react-native";

type JsonValue =
	| string
	| number
	| boolean
	| null
	| JsonValue[]
	| { [key: string]: JsonValue };

type PostHogTraits = Record<string, JsonValue>;

let posthogClient: PostHog | null = null;

export function createPostHogClient(
	apiKey: string | undefined,
	host: string | undefined,
): PostHog | null {
	if (!apiKey || !host) {
		posthogClient = null;
		return null;
	}

	posthogClient = new PostHog(apiKey, {
		captureAppLifecycleEvents: false,
		disableSurveys: true,
		enableSessionReplay: true,
		errorTracking: {
			autocapture: {
				console: [],
				nativeCrashes: true,
				uncaughtExceptions: true,
				unhandledRejections: true,
			},
		},
		host,
		personProfiles: "identified_only",
		sessionReplayConfig: {
			captureLog: false,
			captureNetworkTelemetry: false,
			maskAllImages: true,
			maskAllSandboxedViews: true,
			maskAllTextInputs: true,
		},
	});

	return posthogClient;
}

export function getPostHogClient(): PostHog | null {
	return posthogClient;
}

export function identifyUser(userId: string, traits?: PostHogTraits): void {
	posthogClient?.identify(userId, traits);
}

export function groupHousehold(
	householdId: string,
	properties?: PostHogTraits,
): void {
	posthogClient?.group("household", householdId, properties);
}

export function resetUser(): void {
	posthogClient?.reset();
}

export function captureException(
	error: Error | unknown,
	properties?: PostHogTraits,
): void {
	posthogClient?.captureException(error, properties);
}
