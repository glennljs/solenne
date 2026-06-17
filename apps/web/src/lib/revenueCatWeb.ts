import {
	Purchases,
	type Package as RevenueCatPackage,
	type PurchasesConfig,
} from "@revenuecat/purchases-js";

type RevenueCatPurchases = ReturnType<typeof Purchases.configure>;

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
	const purchases = Purchases.configure({
		apiKey: config.apiKey,
		appUserId: config.appUserId,
	});
	runtime = { ...config, purchases };
	void purchases.preload().catch(() => undefined);
	return purchases;
};

export const getMonthlyPackage = async (
	purchases: RevenueCatPurchases,
	offeringId: string,
): Promise<RevenueCatPackage> => {
	const offerings = await purchases.getOfferings({
		offeringIdentifier: offeringId,
	});
	const offering = offerings.all[offeringId] ?? offerings.current;
	const monthlyPackage =
		offering?.monthly ??
		offering?.availablePackages.find((rcPackage) =>
			rcPackage.identifier.toLowerCase().includes("monthly"),
		);

	if (!monthlyPackage) {
		throw new Error("Monthly trial package is not available.");
	}

	return monthlyPackage;
};

export const getRevenueCatErrorMessage = (error: unknown): string =>
	error instanceof Error && error.message
		? error.message
		: "Billing could not be updated. Please try again.";
