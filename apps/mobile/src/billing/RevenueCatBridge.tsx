import { useQuery } from "convex/react";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";

import { api } from "@/convex/api";
import {
	ensureRevenueCatConfigured,
	getRevenueCatAppUserId,
	getRevenueCatIosKey,
	isRevenueCatAnonymousAppUserId,
	logInRevenueCat,
	logOutRevenueCat,
} from "@/lib/revenueCatNative";

// Configures the native RevenueCat SDK and identifies the signed-in user as the
// RevenueCat app user (matching Convex `users._id`, the same id the backend
// mirror keys on). iOS-only and key-gated, so it no-ops in Expo Go, on Android,
// and in builds without the key — leaving the existing flow untouched.
export const RevenueCatBridge = () => {
	const user = useQuery(api.users.getCurrentUser);
	const iosKey = getRevenueCatIosKey();
	const userId = user === undefined ? undefined : (user?._id ?? null);
	const identityOperationRef = useRef<Promise<void>>(Promise.resolve());

	useEffect(() => {
		if (Platform.OS !== "ios" || !iosKey) return;
		if (userId === undefined) return;

		identityOperationRef.current = identityOperationRef.current
			.catch(() => {})
			.then(async () => {
				try {
					ensureRevenueCatConfigured(iosKey);
					const currentRevenueCatUserId = await getRevenueCatAppUserId();
					const isAnonymous = isRevenueCatAnonymousAppUserId(
						currentRevenueCatUserId,
					);

					if (userId === null) {
						if (!isAnonymous) await logOutRevenueCat().catch(() => {});
						return;
					}

					if (currentRevenueCatUserId === userId) return;
					if (!isAnonymous) await logOutRevenueCat().catch(() => {});
					await logInRevenueCat(userId);
				} catch {
					// Native module missing (e.g. Expo Go) — billing UI stays read-only.
				}
			});
	}, [iosKey, userId]);

	return null;
};
