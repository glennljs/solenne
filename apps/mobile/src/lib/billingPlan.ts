// In-app billing copy/pricing for mobile. Mirrors `apps/web/src/lib/billingPlan.ts`
// so both surfaces stay in parity. The live price is read from the RevenueCat
// package; these are the fallbacks and must match marketing copy
// ("14-day free trial, then $9.99/month").

export type UsageCap = "unlimited" | number;
export type BillingPeriod = "monthly" | "annual";

export const PLAN_NAME = "Household";
export const MONTHLY_PRICE_FALLBACK = "$9.99";
export const TRIAL_LENGTH_DAYS = 14;
export const SUPPORT_EMAIL = "support@solenne.life";

// Default Household caps, mirrored from `convex/lib/billing_plans.ts` PLAN_CONFIG.
export const HOUSEHOLD_PLAN_CAPS = {
	email: 250,
	image: 75,
	ai: 250,
} as const;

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
