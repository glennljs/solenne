import agent from "@convex-dev/agent/convex.config";
import aggregate from "@convex-dev/aggregate/convex.config.js";
import migrations from "@convex-dev/migrations/convex.config.js";
import resend from "@convex-dev/resend/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

// Typed environment variables. Only `v.string`, `v.literal`, unions of those,
// and `v.optional` are supported (values always arrive as strings). Read these
// with `import { env } from "./_generated/server"` instead of `process.env`.
const app = defineApp({
	env: {
		// App URLs
		SITE_URL: v.optional(v.string()),
		PRIVACY_URL: v.optional(v.string()),
		INBOUND_EMAIL_DOMAIN: v.optional(v.string()),

		// Email (Resend)
		RESEND_API_KEY: v.string(),
		RESEND_WEBHOOK_SECRET: v.optional(v.string()),
		NON_TRANSACTIONAL_EMAILS_DISABLED: v.optional(v.string()),
		GLENN_EMAIL: v.optional(v.string()),
		NOREPLY_EMAIL: v.optional(v.string()),
		SUPPORT_EMAIL: v.optional(v.string()),

		// OpenRouter / LLM
		OPENROUTER_API_KEY: v.string(),
		OPENROUTER_BASE_URL: v.optional(v.string()),
		OPENROUTER_MODEL: v.string(),
		OPENROUTER_ATTACHMENT_MODEL: v.optional(v.string()),
		OPENROUTER_PDF_ENGINE: v.optional(v.string()),
		GEMINI_IMAGE_PROCESSING_TIMEOUT_MS: v.optional(v.string()),

		// Email extraction pipeline
		EMAIL_EXTRACTION_PROVIDER: v.optional(v.string()),
		EMAIL_EXTRACTION_TIMEOUT_MS: v.optional(v.string()),
		EMAIL_EXTRACTION_LOG_RAW_RESPONSE: v.optional(v.string()),

		// Billing (RevenueCat)
		REVENUECAT_SECRET_API_KEY: v.optional(v.string()),
		REVENUECAT_WEBHOOK_SECRET: v.optional(v.string()),
		ENFORCE_BILLING: v.optional(v.string()),
		ONBOARDING_RECOVERY_EMAIL_ENABLED: v.optional(v.string()),
		BILLING_ACCEPTANCE_RUNNER_ENABLED: v.optional(v.string()),

		// Billing (Stripe — web Customer Portal sessions). Stripe is the web
		// merchant of record behind RevenueCat; this secret key is used only to
		// mint no-login billing-portal sessions for the household's `cus_…`.
		STRIPE_SECRET_KEY: v.optional(v.string()),

		// Assistant
		ASSISTANT_MODEL: v.optional(v.string()),
		ASSISTANT_MAX_STEPS: v.optional(v.string()),
		ASSISTANT_MAX_OUTPUT_TOKENS: v.optional(v.string()),
		ASSISTANT_PROPOSAL_TTL_MS: v.optional(v.string()),
		ASSISTANT_RECENT_MESSAGES: v.optional(v.string()),

		// Natural-language quick create
		NL_MAX_INPUT_LENGTH: v.optional(v.string()),
		NL_MAX_DRAFTS: v.optional(v.string()),
		NL_QUICKCREATE_LOG_RAW_RESPONSE: v.optional(v.string()),

		// Auth providers (OAuth)
		AUTH_GOOGLE_CLIENT_ID: v.optional(v.string()),
		AUTH_GOOGLE_CLIENT_SECRET: v.optional(v.string()),
		GOOGLE_CLIENT_ID: v.optional(v.string()),
		GOOGLE_CLIENT_SECRET: v.optional(v.string()),
		AUTH_APPLE_CLIENT_ID: v.optional(v.string()),
		AUTH_APPLE_CLIENT_SECRET: v.optional(v.string()),
		AUTH_APPLE_IOS_BUNDLE_ID: v.optional(v.string()),
		AUTH_APPLE_LOCAL_JWKS: v.optional(v.string()),
		AUTH_MOBILE_REDIRECT_SCHEME: v.optional(v.string()),

		// Owner alerts (Telegram)
		OWNER_ALERTS_DISABLED: v.optional(v.string()),
		TELEGRAM_BOT_TOKEN: v.optional(v.string()),
		TELEGRAM_ALERT_CHAT_ID: v.optional(v.string()),

		// Meta Conversions API
		META_PIXEL_ID: v.optional(v.string()),
		META_CONVERSIONS_API_ACCESS_TOKEN: v.optional(v.string()),
		META_GRAPH_API_VERSION: v.optional(v.string()),
		META_CONVERSION_START_AT_MS: v.optional(v.string()),
		META_TEST_EVENT_CODE: v.optional(v.string()),

		// Analytics (PostHog)
		POSTHOG_KEY: v.optional(v.string()),
		POSTHOG_HOST: v.optional(v.string()),

		// Mobile app version policy
		SOLENNE_MIN_SUPPORTED_VERSION: v.optional(v.string()),
		SOLENNE_IOS_APP_STORE_URL: v.optional(v.string()),
		SOLENNE_ANDROID_PLAY_STORE_URL: v.optional(v.string()),
	},
});
app.use(agent);
app.use(aggregate, { name: "waitlistAggregate" });
app.use(migrations);
app.use(resend);

export default app;
