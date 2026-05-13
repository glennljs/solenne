const REQUIRED_ENV = ["EXPO_PUBLIC_CONVEX_URL"] as const;

type RequiredEnvKey = (typeof REQUIRED_ENV)[number];

export type MobileEnv =
	| {
			status: "ready";
			convexUrl: string;
			authRedirectScheme: string;
			posthogHost?: string;
			posthogKey?: string;
	  }
	| {
			status: "missing";
			missingKeys: RequiredEnvKey[];
	  };

const readEnv = (key: string) => {
	const value = process.env[key as keyof typeof process.env];
	return typeof value === "string" ? value.trim() : "";
};

export const getMobileEnv = (): MobileEnv => {
	const convexUrl = readEnv("EXPO_PUBLIC_CONVEX_URL");
	const missingKeys = REQUIRED_ENV.filter((key) => readEnv(key).length === 0);

	if (missingKeys.length > 0) {
		return {
			status: "missing",
			missingKeys,
		};
	}

	return {
		status: "ready",
		convexUrl,
		authRedirectScheme:
			readEnv("EXPO_PUBLIC_AUTH_REDIRECT_SCHEME") || "solenne",
		posthogHost: readEnv("EXPO_PUBLIC_POSTHOG_HOST") || undefined,
		posthogKey: readEnv("EXPO_PUBLIC_POSTHOG_KEY") || undefined,
	};
};
