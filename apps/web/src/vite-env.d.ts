/// <reference types="vite/client" />

interface ImportMetaEnv {
	readonly VITE_CONVEX_URL?: string;
	readonly VITE_META_PIXEL_ID?: string;
	readonly VITE_MARKETING_URL?: string;
	readonly VITE_POSTHOG_HOST?: string;
	readonly VITE_POSTHOG_KEY?: string;
	readonly VITE_POSTHOG_UI_HOST?: string;
	readonly VITE_REVENUECAT_WEB_BILLING_KEY?: string;
}
