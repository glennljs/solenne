// Single source of truth for in-app billing copy/pricing on web. The live price
// is read from the RevenueCat package when checkout is configured; these values
// are the fallback shown before the SDK loads and must match marketing
// (`apps/marketing` — "14-day free trial, then $9.99/month").

export type UsageCap = "unlimited" | number;
export type BillingPeriod = "monthly" | "annual";

export const PLAN_NAME = "Household";
export const MONTHLY_PRICE_FALLBACK = "$9.99";
export const MONTHLY_PERIOD_LABEL = "month";
export const TRIAL_LENGTH_DAYS = 14;
export const SUPPORT_EMAIL = "support@solenne.life";

// Default Household caps, mirrored from `convex/lib/billing_plans.ts` PLAN_CONFIG.
// Used to show what the plan offers to households that aren't subscribed yet
// (whose live `caps` are 0). Keep in sync with the backend plan config.
export const HOUSEHOLD_PLAN_CAPS = {
	email: 250,
	image: 75,
	ai: 1000,
} as const;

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
export const PLAN_INCLUDED_FEATURES = [
	"Email forwarding with automatic extraction",
	"Sol, your AI assistant",
	"Shared household calendar & reminders",
] as const;

export const PARTNER_INVITE_FEATURE = "Partner / co-parent access";

export const formatPeriodLabel = (
	period: BillingPeriod | undefined,
): string | undefined => {
	if (period === "monthly") return "Billed monthly";
	if (period === "annual") return "Billed annually";
	return undefined;
};

const DAY_MS = 24 * 60 * 60 * 1000;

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
