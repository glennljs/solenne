import {
	LogLevel,
	type Offering,
	Purchases,
	type PurchasesConfig,
	type Package as RevenueCatPackage,
} from "@revenuecat/purchases-js";

type RevenueCatPurchases = ReturnType<typeof Purchases.configure>;

export type BillingPeriod = "monthly" | "annual";

export type RevenueCatPackageInfo = {
	rcPackage: RevenueCatPackage;
	period: BillingPeriod;
	priceFormatted: string;
	amountMicros: number;
};

type RevenueCatRuntime = {
	apiKey: string;
	appUserId: string;
	purchases: RevenueCatPurchases;
};

let runtime: RevenueCatRuntime | null = null;

export const getRevenueCatWebBillingKey = (): string | undefined => {
	const key = import.meta.env.VITE_REVENUECAT_WEB_BILLING_KEY?.trim();
	return key || undefined;
};

export const ensureRevenueCatPurchases = (
	config: Pick<PurchasesConfig, "apiKey" | "appUserId">,
): RevenueCatPurchases => {
	if (!config.apiKey) {
		throw new Error("Missing VITE_REVENUECAT_WEB_BILLING_KEY.");
	}
	if (!config.appUserId) {
		throw new Error("Missing RevenueCat app user id.");
	}

	if (
		runtime?.apiKey === config.apiKey &&
		runtime.appUserId === config.appUserId
	) {
		return runtime.purchases;
	}

	runtime?.purchases.close();

	if (import.meta.env.DEV) {
		Purchases.setLogLevel(LogLevel.Verbose);
	}

	const purchases = Purchases.configure({
		apiKey: config.apiKey,
		appUserId: config.appUserId,
	});

	runtime = { ...config, purchases };
	void purchases.preload().catch(() => undefined);
	return purchases;
};

const resolveOffering = (
	offerings: Awaited<ReturnType<RevenueCatPurchases["getOfferings"]>>,
	offeringId: string,
): Offering | undefined =>
	offerings.all[offeringId] ?? offerings.current ?? undefined;

const findPackage = (
	offering: Offering | undefined,
	period: BillingPeriod,
): RevenueCatPackage | undefined => {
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
	rcPackage: RevenueCatPackage,
	period: BillingPeriod,
): RevenueCatPackageInfo => {
	// `webBillingProduct` is the current field; `rcBillingProduct` is the
	// deprecated alias kept for older offerings.
	const product = rcPackage.webBillingProduct ?? rcPackage.rcBillingProduct;
	const price = product.currentPrice;
	return {
		rcPackage,
		period,
		priceFormatted: price.formattedPrice,
		amountMicros: price.amountMicros,
	};
};

/**
 * Resolve the purchasable package for the chosen billing period. Prefers the
 * predefined `$rc_monthly` / `$rc_annual` slots, falling back to an identifier
 * match so custom package keys still resolve.
 */
export const getPackage = async (
	purchases: RevenueCatPurchases,
	offeringId: string,
	period: BillingPeriod = "monthly",
): Promise<RevenueCatPackage> => {
	const offerings = await purchases.getOfferings({
		offeringIdentifier: offeringId,
	});
	const rcPackage = findPackage(resolveOffering(offerings, offeringId), period);
	if (!rcPackage) {
		throw new Error(
			`${period === "annual" ? "Annual" : "Monthly"} plan is not available.`,
		);
	}
	return rcPackage;
};

/**
 * Fetch both billing-period packages (with live prices) so the UI can present a
 * monthly/annual chooser and compute annual savings. Either slot may be `null`
 * if the offering does not configure that period.
 */
export const getOfferingPackages = async (
	purchases: RevenueCatPurchases,
	offeringId: string,
): Promise<{
	monthly: RevenueCatPackageInfo | null;
	annual: RevenueCatPackageInfo | null;
}> => {
	const offerings = await purchases.getOfferings({
		offeringIdentifier: offeringId,
	});
	const offering = resolveOffering(offerings, offeringId);
	const monthly = findPackage(offering, "monthly");
	const annual = findPackage(offering, "annual");
	return {
		monthly: monthly ? toPackageInfo(monthly, "monthly") : null,
		annual: annual ? toPackageInfo(annual, "annual") : null,
	};
};

export const isRevenueCatUserCancelledError = (error: unknown): boolean => {
	if (typeof error !== "object" || error === null) return false;
	const record = error as {
		code?: unknown;
		message?: unknown;
		userCancelled?: unknown;
	};
	if (record.userCancelled === true) return true;
	const code = typeof record.code === "string" ? record.code.toLowerCase() : "";
	const message =
		typeof record.message === "string" ? record.message.toLowerCase() : "";
	return code.includes("cancel") || message.includes("cancel");
};

export const getRevenueCatErrorMessage = (error: unknown): string =>
	error instanceof Error && error.message
		? error.message
		: "Billing could not be updated. Please try again.";
