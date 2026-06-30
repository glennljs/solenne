// Single source of truth for in-app billing copy/pricing on web. The live price
// is read from the RevenueCat package when checkout is configured; these values
// are the fallback shown before the SDK loads and must match marketing
// (`apps/marketing` — "14-day free trial, then $9.99/month").

import {
	DAY_MS,
	HOUSEHOLD_MONTHLY_PRICE_FALLBACK,
	HOUSEHOLD_PARTNER_INVITE_FEATURE,
	HOUSEHOLD_PLAN_CAPS as SHARED_HOUSEHOLD_PLAN_CAPS,
	HOUSEHOLD_PLAN_INCLUDED_FEATURES,
	HOUSEHOLD_PLAN_NAME,
	HOUSEHOLD_TRIAL_LENGTH_DAYS,
	SUPPORT_EMAIL as SHARED_SUPPORT_EMAIL,
	type UsageCap,
} from "@solenne/constants";

export type { UsageCap };
export type BillingPeriod = "monthly" | "annual";

export const PLAN_NAME = HOUSEHOLD_PLAN_NAME;
export const MONTHLY_PRICE_FALLBACK = HOUSEHOLD_MONTHLY_PRICE_FALLBACK;
export const MONTHLY_PERIOD_LABEL = "month";
export const TRIAL_LENGTH_DAYS = HOUSEHOLD_TRIAL_LENGTH_DAYS;
export const SUPPORT_EMAIL = SHARED_SUPPORT_EMAIL;

// Default Household caps from @solenne/constants; the backend plan config uses
// the same values.
export const HOUSEHOLD_PLAN_CAPS = SHARED_HOUSEHOLD_PLAN_CAPS;

export const formatCap = (cap: UsageCap, suffix = ""): string =>
	cap === "unlimited" ? "Unlimited" : `${cap.toLocaleString()}${suffix}`;

export type PlanLimit = { label: string; value: string };

/**
 * The quantitative plan limits, driven by the live `caps` from `getAccess` so
 * comped (unlimited) and override households render correctly.
 */
export const getPlanLimits = (caps: {
	email: UsageCap;
	image: UsageCap;
	ai: UsageCap;
}): PlanLimit[] => [
	{ label: "Emails processed", value: formatCap(caps.email, " / mo") },
	{ label: "Image attachments", value: formatCap(caps.image, " / mo") },
	{ label: "AI assistant requests", value: formatCap(caps.ai, " / mo") },
];

/** Qualitative features that every Household plan includes. */
export const PLAN_INCLUDED_FEATURES = HOUSEHOLD_PLAN_INCLUDED_FEATURES;

export const PARTNER_INVITE_FEATURE = HOUSEHOLD_PARTNER_INVITE_FEATURE;

export const formatPeriodLabel = (
	period: BillingPeriod | undefined,
): string | undefined => {
	if (period === "monthly") return "Billed monthly";
	if (period === "annual") return "Billed annually";
	return undefined;
};

/** Whole days remaining until the trial ends (0 once elapsed, undefined if no trial). */
export const trialDaysLeft = (
	trialEndsAt: number | undefined,
	now = Date.now(),
): number | undefined => {
	if (trialEndsAt === undefined) return undefined;
	const remaining = trialEndsAt - now;
	if (remaining <= 0) return 0;
	return Math.ceil(remaining / DAY_MS);
};

/** Percentage saved by paying annually vs. 12× the monthly price (undefined if not a saving). */
export const annualSavingsPercent = (
	monthlyAmountMicros: number,
	annualAmountMicros: number,
): number | undefined => {
	if (monthlyAmountMicros <= 0 || annualAmountMicros <= 0) return undefined;
	const yearlyAtMonthly = monthlyAmountMicros * 12;
	const pct = Math.round(
		((yearlyAtMonthly - annualAmountMicros) / yearlyAtMonthly) * 100,
	);
	return pct > 0 ? pct : undefined;
};
