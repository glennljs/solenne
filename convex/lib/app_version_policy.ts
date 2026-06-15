export type AppVersionPlatform = "ios" | "android" | "unknown";

export type AppVersionPolicyResponse = {
	platform: AppVersionPlatform;
	current: {
		appVersion: string | null;
		buildNumber: string | null;
	};
	minimum: {
		appVersion: string | null;
	};
	update: {
		required: boolean;
		message: string;
		storeUrl: string | null;
	};
};

type Env = Record<string, string | undefined>;

type BuildPolicyArgs = {
	platform: AppVersionPlatform;
	appVersion?: string | null;
	buildNumber?: string | null;
	env?: Env;
};

const FORCE_UPDATE_MESSAGE =
	"This version of Solenne is no longer supported. Update to continue.";

const clean = (value: string | null | undefined): string | null => {
	const trimmed = value?.trim();
	return trimmed ? trimmed : null;
};

export const normalizeAppVersionPlatform = (
	value: string | null | undefined,
): AppVersionPlatform => {
	const normalized = clean(value)?.toLowerCase();
	if (normalized === "ios" || normalized === "android") return normalized;
	return "unknown";
};

const envValue = (env: Env, key: string) => clean(env[key]);

const platformEnvValue = (
	env: Env,
	platform: AppVersionPlatform,
	iosKey: string,
	androidKey: string,
): string | null => {
	if (platform === "ios") return envValue(env, iosKey);
	if (platform === "android") return envValue(env, androidKey);
	return null;
};

const parseNumericSegments = (value: string | null): number[] | null => {
	if (!value || !/^\d+(?:\.\d+)*$/.test(value)) return null;
	return value.split(".").map((segment) => Number(segment));
};

const compareNumericVersions = (
	left: string | null,
	right: string | null,
): number | null => {
	const leftSegments = parseNumericSegments(left);
	const rightSegments = parseNumericSegments(right);
	if (!leftSegments || !rightSegments) return null;
	const length = Math.max(leftSegments.length, rightSegments.length);
	for (let index = 0; index < length; index += 1) {
		const leftSegment = leftSegments[index] ?? 0;
		const rightSegment = rightSegments[index] ?? 0;
		if (leftSegment < rightSegment) return -1;
		if (leftSegment > rightSegment) return 1;
	}
	return 0;
};

const isBelow = (current: string | null, minimum: string | null): boolean => {
	if (!current || !minimum) return false;
	const comparison = compareNumericVersions(current, minimum);
	return comparison !== null && comparison < 0;
};

export const buildAppVersionPolicyResponse = ({
	platform,
	appVersion,
	buildNumber,
	env = process.env,
}: BuildPolicyArgs): AppVersionPolicyResponse => {
	const currentAppVersion = clean(appVersion);
	const currentBuildNumber = clean(buildNumber);
	const minSupportedVersion = envValue(env, "SOLENNE_MIN_SUPPORTED_VERSION");
	const storeUrl = platformEnvValue(
		env,
		platform,
		"SOLENNE_IOS_APP_STORE_URL",
		"SOLENNE_ANDROID_PLAY_STORE_URL",
	);
	const required = isBelow(currentAppVersion, minSupportedVersion);

	return {
		platform,
		current: {
			appVersion: currentAppVersion,
			buildNumber: currentBuildNumber,
		},
		minimum: {
			appVersion: minSupportedVersion,
		},
		update: {
			required,
			message: required ? FORCE_UPDATE_MESSAGE : "",
			storeUrl,
		},
	};
};
