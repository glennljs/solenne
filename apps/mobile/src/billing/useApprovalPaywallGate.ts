import { getBillingWriteBlockReasonFromError } from "@solenne/constants";
import { useAction, useMutation } from "convex/react";
import { useCallback } from "react";
import { Platform } from "react-native";

import { usePlanningWriteGate } from "@/billing/usePlanningWriteGate";
import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import {
	ensureRevenueCatConfigured,
	getRevenueCatErrorMessage,
	getRevenueCatIosKey,
	logInRevenueCat,
	PAYWALL_RESULT,
	presentTrialPaywall,
} from "@/lib/revenueCatNative";

export type ApprovalGateOutcome = "completed" | "blocked";

// Wraps a candidate-approval mutation with the trial paywall for
// never-trialed households. When the current user is the household owner
// with billing status "none" and access says planning writes are blocked
// (mirroring the server gate, requireHouseholdPlanningWriteAccess), we
// present the RevenueCat trial paywall (the exact PaywallStep sequence)
// and, on purchase/restore, sync billing state and run the approval once.
// If the user dismisses the paywall we
// stop there — the paywall itself was the billing prompt. Every other case —
// non-owners, already-trialed households, non-iOS builds, missing RevenueCat
// key, paywalls that failed to present — falls back to today's blocked
// messaging, so the user always lands back on the visible read-only
// candidates.
//
// Non-billing errors are rethrown unchanged for the call site's own error
// handling.
export const useApprovalPaywallGate = () => {
	const { access, ensureCanWrite, handleWriteError, household, isOwner } =
		usePlanningWriteGate();
	const preparePurchase = useMutation(api.billing.preparePurchase);
	const syncBillingState = useAction(api.billing.syncCurrentUserBillingState);

	const iosKey = getRevenueCatIosKey();
	const purchasesAvailable = Platform.OS === "ios" && Boolean(iosKey);
	const householdId = household?._id;
	const paywallEligible =
		purchasesAvailable &&
		isOwner &&
		access?.status === "none" &&
		householdId !== undefined;

	const runApproval = useCallback(
		async (
			action: () => Promise<unknown>,
			actionName: string,
		): Promise<ApprovalGateOutcome> => {
			if (!paywallEligible || !iosKey || householdId === undefined) {
				// Today's behavior, unchanged: block up-front when access says
				// read-only, and surface the blocked prompt if the server still
				// rejects the write.
				if (!ensureCanWrite(actionName)) return "blocked";
				try {
					await action();
					return "completed";
				} catch (error) {
					if (handleWriteError(error, actionName)) return "blocked";
					throw error;
				}
			}

			// Never-trialed owner. The server gate and the getAccess query share
			// the same canWritePlanning computation (getHouseholdBillingAccess),
			// so when access already says read-only we open the paywall directly
			// instead of sending a doomed mutation — the expected ConvexError
			// would red-box dev builds via the Convex client's console logging.
			// The server gate stays authoritative: if access is stale and the
			// write still throws, we fall through to the paywall the same way.
			let blockedError: unknown;
			if (access?.canWritePlanning) {
				try {
					await action();
					return "completed";
				} catch (error) {
					if (!getBillingWriteBlockReasonFromError(error)) throw error;
					blockedError = error;
				}
			}

			try {
				const prepared = await preparePurchase({ householdId });
				ensureRevenueCatConfigured(iosKey);
				await logInRevenueCat(prepared.appUserId);
				trackEvent("billing_checkout_opened", {
					surface: "ios",
					source: "approval",
					plan: "none",
					status: "none",
				});
				const result = await presentTrialPaywall();
				if (
					result === PAYWALL_RESULT.PURCHASED ||
					result === PAYWALL_RESULT.RESTORED
				) {
					const synced = await syncBillingState({ householdId });
					trackEvent("billing_checkout_completed", {
						surface: "ios",
						source: "approval",
						resultingStatus: synced.status,
					});
					try {
						await action();
						return "completed";
					} catch (retryError) {
						if (handleWriteError(retryError, actionName)) return "blocked";
						throw retryError;
					}
				}
				if (result === PAYWALL_RESULT.CANCELLED) {
					trackEvent("billing_checkout_canceled", {
						surface: "ios",
						source: "approval",
					});
					// The paywall was the billing prompt; stacking the blocked
					// alert on top would double-prompt the user.
					return "blocked";
				}
				// ERROR / NOT_PRESENTED — no usable paywall was shown.
				trackEvent("billing_checkout_failed", {
					surface: "ios",
					source: "approval",
				});
			} catch (paywallError) {
				trackEvent("billing_checkout_failed", {
					surface: "ios",
					source: "approval",
					error: getRevenueCatErrorMessage(paywallError),
				});
			}
			// The user never saw a paywall, so fall back to the existing
			// blocked messaging.
			if (blockedError !== undefined) {
				handleWriteError(blockedError, actionName);
			} else {
				ensureCanWrite(actionName);
			}
			return "blocked";
		},
		[
			access,
			ensureCanWrite,
			handleWriteError,
			householdId,
			iosKey,
			paywallEligible,
			preparePurchase,
			syncBillingState,
		],
	);

	return { runApproval };
};
