const REQUIRED_ENV = ["EXPO_PUBLIC_CONVEX_URL"] as const;

type RequiredEnvKey = (typeof REQUIRED_ENV)[number];

export type MobileEnv =
	| {
			status: "ready";
			convexUrl: string;
			authRedirectScheme: string;
			metaAppId?: string;
			metaClientToken?: string;
			posthogHost?: string;
			posthogKey?: string;
			revenueCatIosKey?: string;
	  }
	| {
			status: "missing";
			missingKeys: RequiredEnvKey[];
	  };

const readMobileEnv = () => {
	const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL?.trim() ?? "";
	const authRedirectScheme =
		process.env.EXPO_PUBLIC_AUTH_REDIRECT_SCHEME?.trim() ?? "";
	const posthogHost = process.env.EXPO_PUBLIC_POSTHOG_HOST?.trim() ?? "";
	const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY?.trim() ?? "";
	const revenueCatIosKey =
		process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY?.trim() ?? "";
	const metaAppId = process.env.EXPO_PUBLIC_META_APP_ID?.trim() ?? "";
	const metaClientToken =
		process.env.EXPO_PUBLIC_META_CLIENT_TOKEN?.trim() ?? "";

	return {
		authRedirectScheme,
		convexUrl,
		metaAppId,
		metaClientToken,
		posthogHost,
		posthogKey,
		revenueCatIosKey,
	};
};

export const getMobileEnv = (): MobileEnv => {
	const env = readMobileEnv();
	const missingKeys = REQUIRED_ENV.filter(
		(key) => key === "EXPO_PUBLIC_CONVEX_URL" && env.convexUrl.length === 0,
	);

	if (missingKeys.length > 0) {
		return {
			status: "missing",
			missingKeys,
		};
	}

	return {
		status: "ready",
		convexUrl: env.convexUrl,
		authRedirectScheme: env.authRedirectScheme || "solenne",
		metaAppId: env.metaAppId || undefined,
		metaClientToken: env.metaClientToken || undefined,
		posthogHost: env.posthogHost || undefined,
		posthogKey: env.posthogKey || undefined,
		revenueCatIosKey: env.revenueCatIosKey || undefined,
	};
};
