// In-app billing copy/pricing for mobile. Mirrors `apps/web/src/lib/billingPlan.ts`
// so both surfaces stay in parity. The live price is read from the RevenueCat
// package; these are the fallbacks and must match marketing copy
// ("14-day free trial, then $9.99/month").

import {
	DAY_MS,
	HOUSEHOLD_MONTHLY_PRICE_FALLBACK,
	HOUSEHOLD_PARTNER_INVITE_FEATURE,
	HOUSEHOLD_PLAN_INCLUDED_FEATURES,
	HOUSEHOLD_PLAN_NAME,
	HOUSEHOLD_TRIAL_LENGTH_DAYS,
	HOUSEHOLD_PLAN_CAPS as SHARED_HOUSEHOLD_PLAN_CAPS,
	SUPPORT_EMAIL as SHARED_SUPPORT_EMAIL,
	type UsageCap,
} from "@solenne/constants";

export type { UsageCap };
export type BillingPeriod = "monthly" | "annual";

export const PLAN_NAME = HOUSEHOLD_PLAN_NAME;
export const MONTHLY_PRICE_FALLBACK = HOUSEHOLD_MONTHLY_PRICE_FALLBACK;
export const TRIAL_LENGTH_DAYS = HOUSEHOLD_TRIAL_LENGTH_DAYS;
export const SUPPORT_EMAIL = SHARED_SUPPORT_EMAIL;

// Default Household caps from @solenne/constants; the backend plan config uses
// the same values.
export const HOUSEHOLD_PLAN_CAPS = SHARED_HOUSEHOLD_PLAN_CAPS;

export const formatCap = (cap: UsageCap, suffix = ""): string =>
	cap === "unlimited" ? "Unlimited" : `${cap.toLocaleString()}${suffix}`;

export type PlanLimit = { label: string; value: string };

export const getPlanLimits = (caps: {
	email: UsageCap;
	image: UsageCap;
	ai: UsageCap;
}): PlanLimit[] => [
	{ label: "Emails processed", value: formatCap(caps.email, " / mo") },
	{ label: "Image attachments", value: formatCap(caps.image, " / mo") },
	{ label: "AI assistant requests", value: formatCap(caps.ai, " / mo") },
];

export const PLAN_INCLUDED_FEATURES = HOUSEHOLD_PLAN_INCLUDED_FEATURES;

export const PARTNER_INVITE_FEATURE = HOUSEHOLD_PARTNER_INVITE_FEATURE;

export const formatPeriodLabel = (
	period: BillingPeriod | undefined,
): string | undefined => {
	if (period === "monthly") return "Billed monthly";
	if (period === "annual") return "Billed annually";
	return undefined;
};

export const trialDaysLeft = (
	trialEndsAt: number | undefined,
	now = Date.now(),
): number | undefined => {
	if (trialEndsAt === undefined) return undefined;
	const remaining = trialEndsAt - now;
	if (remaining <= 0) return 0;
	return Math.ceil(remaining / DAY_MS);
};

/** Percentage saved by paying annually vs. 12× monthly (same unit for both args). */
export const annualSavingsPercent = (
	monthlyAmount: number,
	annualAmount: number,
): number | undefined => {
	if (monthlyAmount <= 0 || annualAmount <= 0) return undefined;
	const yearlyAtMonthly = monthlyAmount * 12;
	const pct = Math.round(
		((yearlyAtMonthly - annualAmount) / yearlyAtMonthly) * 100,
	);
	return pct > 0 ? pct : undefined;
};
