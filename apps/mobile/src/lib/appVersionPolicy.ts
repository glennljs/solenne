import type { ConvexReactClient } from "convex/react";
import * as Application from "expo-application";
import Constants from "expo-constants";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { api } from "@/convex/api";

type AppVersionPlatform = "ios" | "android" | "unknown";

export type AppVersionPolicy = {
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

export type AppVersionPolicyState =
	| { status: "loading" }
	| { status: "ready"; policy: AppVersionPolicy }
	| { status: "unavailable" }
	| { status: "skipped" };

type CurrentAppVersion = {
	platform: AppVersionPlatform;
	appVersion?: string;
	buildNumber?: string;
};

export type AppVersionPolicyArgs = {
	platform: AppVersionPlatform;
	appVersion?: string;
	buildNumber?: string;
};

const POLICY_TIMEOUT_MS = 4000;

const getPlatform = (): AppVersionPlatform => {
	if (Platform.OS === "ios" || Platform.OS === "android") return Platform.OS;
	return "unknown";
};

export const getCurrentAppVersion = (): CurrentAppVersion => ({
	platform: getPlatform(),
	appVersion:
		Application.nativeApplicationVersion ??
		Constants.expoConfig?.version ??
		undefined,
	buildNumber: Application.nativeBuildVersion ?? undefined,
});

export const buildAppVersionPolicyArgs = (
	current: CurrentAppVersion,
): AppVersionPolicyArgs => {
	const args: AppVersionPolicyArgs = { platform: current.platform };
	if (current.appVersion) args.appVersion = current.appVersion;
	if (current.buildNumber) args.buildNumber = current.buildNumber;
	return args;
};

export const queryAppVersionPolicy = async (
	convex: ConvexReactClient,
	current = getCurrentAppVersion(),
): Promise<AppVersionPolicy | null> => {
	let timeout: ReturnType<typeof setTimeout> | undefined;
	try {
		return await Promise.race([
			convex.query(
				api.app_version_policy.get,
				buildAppVersionPolicyArgs(current),
			),
			new Promise<null>((resolve) => {
				timeout = setTimeout(() => resolve(null), POLICY_TIMEOUT_MS);
			}),
		]);
	} catch {
		return null;
	} finally {
		if (timeout) clearTimeout(timeout);
	}
};

export const useAppVersionPolicy = (
	convex: ConvexReactClient | null,
): AppVersionPolicyState => {
	const [state, setState] = useState<AppVersionPolicyState>(
		convex ? { status: "loading" } : { status: "skipped" },
	);

	useEffect(() => {
		if (!convex) {
			setState({ status: "skipped" });
			return;
		}

		let isMounted = true;
		setState({ status: "loading" });
		void queryAppVersionPolicy(convex).then((policy) => {
			if (!isMounted) return;
			setState(
				policy ? { status: "ready", policy } : { status: "unavailable" },
			);
		});

		return () => {
			isMounted = false;
		};
	}, [convex]);

	return state;
};
