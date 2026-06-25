import Purchases, {
	type PurchasesOffering,
	type PurchasesPackage,
} from "react-native-purchases";
import RevenueCatUI, { PAYWALL_RESULT } from "react-native-purchases-ui";

import { getMobileEnv } from "@/env";

export { PAYWALL_RESULT };

// The entitlement that unlocks paid write features (forwarding, ingestion, AI).
// Mirrors the backend constant in convex/billing.ts.
export const HOUSEHOLD_ENTITLEMENT_ID = "household";
export const RESTORE_LINKED_ELSEWHERE_MESSAGE =
	"This App Store purchase is linked to another Solenne account. Sign in with that account or contact support.";

// Thin wrapper around the native RevenueCat SDK. iOS-only: web households pay
// through Stripe and are mirrored into Convex, so Android/other platforms never
// configure the SDK (see Workstream D iOS-compliance note). Configuration is
// idempotent — `ensureRevenueCatConfigured` no-ops once the key is set.

let configuredKey: string | null = null;

export const getRevenueCatIosKey = (): string | undefined => {
	const env = getMobileEnv();
	return env.status === "ready" ? env.revenueCatIosKey : undefined;
};

export const isRevenueCatConfigured = (): boolean => configuredKey !== null;

export const ensureRevenueCatConfigured = (apiKey: string): void => {
	if (!apiKey) throw new Error("Missing EXPO_PUBLIC_REVENUECAT_IOS_KEY.");
	if (configuredKey === apiKey) return;
	Purchases.configure({ apiKey });
	configuredKey = apiKey;
};

export const logInRevenueCat = async (appUserId: string): Promise<void> => {
	if (!appUserId) throw new Error("Missing RevenueCat app user id.");
	await Purchases.logIn(appUserId);
};

export const getRevenueCatAppUserId = async (): Promise<string> =>
	await Purchases.getAppUserID();

export const isRevenueCatAnonymousAppUserId = (appUserId: string): boolean =>
	appUserId.startsWith("$RCAnonymousID:");

// Reset the SDK to a fresh anonymous identity when the Solenne user signs out,
// so the next signed-in user can't inherit the previous user's RevenueCat
// customer. `logOut` throws if the current user is already anonymous, so the
// caller should ignore that case.
export const logOutRevenueCat = async (): Promise<void> => {
	await Purchases.logOut();
};

export type BillingPeriod = "monthly" | "annual";

export type NativePackageInfo = {
	rcPackage: PurchasesPackage;
	period: BillingPeriod;
	priceString: string;
	price: number;
};

const findPackage = (
	offering: PurchasesOffering | undefined,
	period: BillingPeriod,
): PurchasesPackage | undefined => {
	if (!offering) return undefined;
	const direct = period === "annual" ? offering.annual : offering.monthly;
	return (
		direct ??
		offering.availablePackages.find((rcPackage) =>
			rcPackage.identifier.toLowerCase().includes(period),
		) ??
		undefined
	);
};

const toPackageInfo = (
	rcPackage: PurchasesPackage,
	period: BillingPeriod,
): NativePackageInfo => ({
	rcPackage,
	period,
	priceString: rcPackage.product.priceString,
	price: rcPackage.product.price,
});

/** Resolve the purchasable package for the chosen billing period. */
export const getPackage = async (
	offeringId: string,
	period: BillingPeriod = "monthly",
): Promise<PurchasesPackage> => {
	const offerings = await Purchases.getOfferings();
	const offering = offerings.all[offeringId] ?? offerings.current ?? undefined;
	const rcPackage = findPackage(offering, period);
	if (!rcPackage) {
		throw new Error(
			`${period === "annual" ? "Annual" : "Monthly"} plan is not available.`,
		);
	}
	return rcPackage;
};

/** Fetch both billing-period packages (with prices) for the plan chooser. */
export const getOfferingPackages = async (
	offeringId: string,
): Promise<{
	monthly: NativePackageInfo | null;
	annual: NativePackageInfo | null;
}> => {
	const offerings = await Purchases.getOfferings();
	const offering = offerings.all[offeringId] ?? offerings.current ?? undefined;
	const monthly = findPackage(offering, "monthly");
	const annual = findPackage(offering, "annual");
	return {
		monthly: monthly ? toPackageInfo(monthly, "monthly") : null,
		annual: annual ? toPackageInfo(annual, "annual") : null,
	};
};

export const purchaseTrialPackage = async (
	rcPackage: PurchasesPackage,
): Promise<void> => {
	await Purchases.purchasePackage(rcPackage);
};

export const restoreRevenueCatPurchases = async (): Promise<void> => {
	await Purchases.restorePurchases();
};

/**
 * Present RevenueCat's dashboard-configured paywall for the household entitlement.
 * Resolves with the PAYWALL_RESULT describing how the sheet closed (PURCHASED,
 * RESTORED, CANCELLED, ERROR, or NOT_PRESENTED when the entitlement is already
 * active). The SDK must be configured and logged in first via
 * `ensureRevenueCatConfigured` + `logInRevenueCat`. Requires a paywall attached to
 * the offering in the RevenueCat dashboard, or it resolves NOT_PRESENTED.
 */
export const presentTrialPaywall = async (): Promise<PAYWALL_RESULT> =>
	await RevenueCatUI.presentPaywallIfNeeded({
		requiredEntitlementIdentifier: HOUSEHOLD_ENTITLEMENT_ID,
	});

/**
 * Present RevenueCat's native Customer Center — the in-app subscription
 * management sheet (status, cancel, plan changes, restore, promo offers). What
 * it offers is configured in the RevenueCat dashboard. Resolves when the sheet
 * is dismissed; the SDK must be configured first via `ensureRevenueCatConfigured`.
 */
export const presentCustomerCenter = async (): Promise<void> => {
	await RevenueCatUI.presentCustomerCenter();
};

// RevenueCat surfaces a user-initiated cancel as `userCancelled` on the thrown
// error; callers treat that as a no-op rather than an error to display.
export const isUserCancelledError = (error: unknown): boolean =>
	typeof error === "object" &&
	error !== null &&
	"userCancelled" in error &&
	(error as { userCancelled?: boolean }).userCancelled === true;

const getErrorData = (error: unknown): Record<string, unknown> | null =>
	typeof error === "object" &&
	error !== null &&
	"data" in error &&
	typeof (error as { data?: unknown }).data === "object" &&
	(error as { data?: unknown }).data !== null
		? ((error as { data: Record<string, unknown> }).data ?? null)
		: null;

const getErrorMessage = (error: unknown): string => {
	const data = getErrorData(error);
	if (typeof data?.message === "string") return data.message;
	if (error instanceof Error) return error.message;
	if (typeof error === "object" && error !== null && "message" in error) {
		return String((error as { message?: unknown }).message ?? "");
	}
	return typeof error === "string" ? error : "";
};

const getErrorCode = (error: unknown): string => {
	const data = getErrorData(error);
	if (typeof data?.code === "string") return data.code;
	if (typeof error === "object" && error !== null && "code" in error) {
		return String((error as { code?: unknown }).code ?? "");
	}
	return "";
};

export const isRestoreLinkedElsewhereError = (error: unknown): boolean => {
	const message = getErrorMessage(error).toLowerCase();
	const code = getErrorCode(error).toLowerCase();
	const dataText = JSON.stringify(getErrorData(error) ?? {}).toLowerCase();
	const searchText = `${message} ${code} ${dataText}`;
	return (
		searchText.includes("restore_linked_elsewhere") ||
		searchText.includes("linked to another solenne account") ||
		searchText.includes("already associated with a different") ||
		(searchText.includes("receipt") && searchText.includes("already")) ||
		searchText.includes("receipt_already") ||
		searchText.includes("already_in_use")
	);
};

export const getRevenueCatErrorMessage = (error: unknown): string => {
	const message = getErrorMessage(error);
	return message || "Billing could not be updated. Please try again.";
};
