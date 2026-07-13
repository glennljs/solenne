// Shared configuration constants used across the Convex backend and the web +
// mobile apps. Put runtime values that must stay in sync here so there's a
// single source of truth — e.g. UI copy that quotes a backend retention window.

/**
 * How long a stored-but-unprocessed ("withheld") inbound email is retained
 * before the daily prune cron deletes it. Read-only households accumulate these
 * until they subscribe; this bounds how long their content is kept.
 */
export const WITHHELD_RETENTION_DAYS = 30;

/**
 * Maximum number of withheld emails retained per household. The newest N are
 * kept; older ones are dropped at insert time.
 */
export const WITHHELD_MAX_PER_HOUSEHOLD = 100;

// Milliseconds in one day.
export const DAY_MS = 86_400_000;

// Days shown as upcoming in inbox views.
export const UPCOMING_WINDOW_DAYS = 7;

// Digits in emailed auth verification codes.
export const EMAIL_VERIFICATION_CODE_LENGTH = 6;

// Public support inbox for customer help.
export const SUPPORT_EMAIL = "support@solenne.life";

// Default sender inbox for product emails.
export const NOREPLY_EMAIL = "noreply@solenne.life";

// Default founder inbox for welcome emails.
export const GLENN_EMAIL = "glenn@solenne.life";

// Public marketing-site base URL.
export const MARKETING_SITE_URL = "https://solenne.life";

// Signed-in web app base URL.
export const WEB_APP_URL = "https://app.solenne.life";

// Public Terms page path.
export const MARKETING_TERMS_PATH = "/terms";

// Public Privacy page path.
export const MARKETING_PRIVACY_PATH = "/privacy";

// Public pricing note path.
export const MARKETING_PRICING_NOTE_PATH = "/pricing#note-on-pricing";

// Public Terms page URL.
export const MARKETING_TERMS_URL = `${MARKETING_SITE_URL}${MARKETING_TERMS_PATH}`;

// Public Privacy page URL.
export const MARKETING_PRIVACY_URL = `${MARKETING_SITE_URL}${MARKETING_PRIVACY_PATH}`;

// Customer-facing paid plan name.
export const HOUSEHOLD_PLAN_NAME = "Household";

// Fallback monthly price before store pricing loads.
export const HOUSEHOLD_MONTHLY_PRICE_FALLBACK = "$9.99";

// Default free-trial duration for a household plan.
export const HOUSEHOLD_TRIAL_LENGTH_DAYS = 14;

// Default monthly usage caps for the paid household plan.
export const HOUSEHOLD_PLAN_CAPS = {
	email: 250,
	image: 75,
	ai: 250,
} as const;

// Features shown for the paid household plan.
export const HOUSEHOLD_PLAN_INCLUDED_FEATURES = [
	"Email forwarding with automatic extraction",
	"Sol, your AI assistant",
	"Shared household calendar & reminders",
] as const;

// Feature label for the partner invite limit.
export const HOUSEHOLD_PARTNER_INVITE_FEATURE = "Partner / co-parent access";

// RevenueCat entitlement that unlocks household access.
export const REVENUECAT_HOUSEHOLD_ENTITLEMENT_ID = "household";

// RevenueCat offering used for checkout.
export const REVENUECAT_DEFAULT_OFFERING_ID = "default";

// Error code when a restored purchase belongs elsewhere.
export const RESTORE_LINKED_ELSEWHERE_CODE = "restore_linked_elsewhere";

// Structured Convex error returned when billing enforcement makes planning
// mutations read-only. Clients use the reason to show the correct checkout copy.
export const BILLING_WRITE_REQUIRED_CODE = "billing_write_required";

export type BillingWriteBlockReason =
	| "trial_not_started"
	| "trial_ended"
	| "subscription_inactive";

export type BillingPrompt = {
	title: string;
	message: string;
	ctaLabel?: "Start free trial" | "Subscribe" | "Resubscribe";
};

export const getBillingPrompt = (
	reason: BillingWriteBlockReason,
	isOwner: boolean,
): BillingPrompt => {
	if (!isOwner) {
		return {
			title:
				reason === "trial_not_started"
					? "Free trial not started"
					: reason === "trial_ended"
						? "Free trial ended"
						: "Subscription required",
			message:
				"This household doesn't have active access. Ask a household owner to start or renew the plan.",
		};
	}

	if (reason === "trial_not_started") {
		return {
			title: "Start your free trial",
			message: `Start your ${HOUSEHOLD_TRIAL_LENGTH_DAYS}-day free trial to use Solenne's AI and create or change tasks.`,
			ctaLabel: "Start free trial",
		};
	}
	if (reason === "trial_ended") {
		return {
			title: "Your free trial has ended",
			message: "Subscribe to keep using Solenne's AI and creating or changing tasks.",
			ctaLabel: "Subscribe",
		};
	}
	return {
		title: "Subscription required",
		message:
			"This household's subscription is no longer active. Resubscribe to keep using Solenne.",
		ctaLabel: "Resubscribe",
	};
};

const isBillingWriteBlockReason = (
	value: unknown,
): value is BillingWriteBlockReason =>
	value === "trial_not_started" ||
	value === "trial_ended" ||
	value === "subscription_inactive";

export const getBillingWriteBlockReasonFromError = (
	error: unknown,
): BillingWriteBlockReason | null => {
	if (typeof error !== "object" || error === null) return null;
	const rawData = "data" in error ? (error as { data?: unknown }).data : null;
	let data: Record<string, unknown> | null = null;
	if (typeof rawData === "object" && rawData !== null) {
		data = rawData as Record<string, unknown>;
	} else if (typeof rawData === "string") {
		try {
			const parsed: unknown = JSON.parse(rawData);
			if (typeof parsed === "object" && parsed !== null) {
				data = parsed as Record<string, unknown>;
			}
		} catch {
			return null;
		}
	}
	if (data?.code !== BILLING_WRITE_REQUIRED_CODE) return null;
	return isBillingWriteBlockReason(data.reason) ? data.reason : null;
};

export type UsageCap = "unlimited" | number;

// Fixed palette for kid color tokens. Stored on `kids.color` as the token name
// so the hex can be tuned later without a data migration. Order matters: new
// kids pick the first least-used token, so adjacent kids get distinct colors.
export const KID_COLOR_TOKENS = [
	"coral",
	"marigold",
	"sage",
	"teal",
	"sky",
	"iris",
	"plum",
	"clay",
] as const;

export type KidColorToken = (typeof KID_COLOR_TOKENS)[number];

export const KID_COLOR_HEX: Record<KidColorToken, string> = {
	coral: "#c26d5c",
	marigold: "#c1913f",
	sage: "#5b7b5f",
	teal: "#4e8886",
	sky: "#5f87ad",
	iris: "#7d72a8",
	plum: "#a2688f",
	clay: "#a08063",
};

export const DEFAULT_KID_COLOR: KidColorToken = "coral";

export const isKidColorToken = (value: string): value is KidColorToken =>
	(KID_COLOR_TOKENS as readonly string[]).includes(value);

// Unknown tokens (e.g. from a future palette on a newer client) fall back to
// the default so old clients still render something sensible.
export const getKidColorHex = (token: string | undefined): string =>
	token && isKidColorToken(token)
		? KID_COLOR_HEX[token]
		: KID_COLOR_HEX[DEFAULT_KID_COLOR];

// Households with more kids than palette colors recycle tokens; the UI
// disambiguates with initials in the dot.
export const pickNextKidColor = (
	usedTokens: readonly string[],
): KidColorToken => {
	let best: KidColorToken = KID_COLOR_TOKENS[0];
	let bestCount = Number.POSITIVE_INFINITY;
	for (const token of KID_COLOR_TOKENS) {
		const count = usedTokens.filter((used) => used === token).length;
		if (count < bestCount) {
			best = token;
			bestCount = count;
		}
	}
	return best;
};

// Sanity bound on kids per household (covers large/blended families while
// keeping the kid list a cheap prompt payload).
export const MAX_KIDS_PER_HOUSEHOLD = 12;

// Bounds for kid names and aliases (aliases feed extraction matching).
export const MAX_KID_NAME_LENGTH = 60;
export const MAX_KID_ALIASES = 8;

// Local hour (0-23, household timezone) when due reminders and the weekly
// digest are sent if the user hasn't picked one. Must match what the backend
// assumes for notificationPrefs rows without a reminderHour.
export const DEFAULT_REMINDER_HOUR = 8;

// Formats an hour of day as e.g. "6:00 AM" / "10:00 PM" for reminder-time UI.
export const formatReminderHourLabel = (hour: number): string => {
	const normalized = ((hour % 24) + 24) % 24;
	const period = normalized < 12 ? "AM" : "PM";
	const display = normalized % 12 === 0 ? 12 : normalized % 12;
	return `${display}:00 ${period}`;
};

// Reminder-time choices offered in settings: 6 AM through 10 PM. The backend
// accepts 0-23, but the UI skips the small hours (also avoids offering times
// DST transitions can skip).
export const REMINDER_HOUR_OPTIONS: Array<{ value: number; label: string }> =
	Array.from({ length: 17 }, (_, index) => {
		const hour = index + 6;
		return { value: hour, label: formatReminderHourLabel(hour) };
	});
