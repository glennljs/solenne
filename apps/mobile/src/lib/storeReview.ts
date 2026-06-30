import * as Linking from "expo-linking";
import * as StoreReview from "expo-store-review";

import { log } from "@/lib/logger";

/**
 * Whether the OS can show the native in-app review dialog right now. Used to
 * gate the *contextual* prompt (fired after a positive action). Note the OS
 * still throttles `requestReview()` independently and gives no result, so a
 * `true` here does not guarantee the dialog actually appears.
 */
export const isReviewAvailable = async (): Promise<boolean> => {
	try {
		return await StoreReview.isAvailableAsync();
	} catch (error) {
		log.warn("StoreReview.isAvailableAsync failed", {
			error: error instanceof Error ? error.message : String(error),
		});
		return false;
	}
};

/** Fires the native, no-UI review prompt. Resolves once the OS has handled it. */
export const requestReview = async (): Promise<void> => {
	await StoreReview.requestReview();
};

/**
 * Opens the App Store "write a review" page — the HIG-correct destination for an
 * *explicit* "Rate us" button (the Settings row). Relies on `ios.appStoreUrl`
 * being set in the Expo app config; returns false (no-op) until that exists.
 */
export const openWriteReview = async (): Promise<boolean> => {
	const storeUrl = StoreReview.storeUrl();
	if (!storeUrl) {
		log.warn(
			"StoreReview.storeUrl() is null — set ios.appStoreUrl in app config to enable the Rate Solenne row",
		);
		return false;
	}
	const separator = storeUrl.includes("?") ? "&" : "?";
	await Linking.openURL(`${storeUrl}${separator}action=write-review`);
	return true;
};
