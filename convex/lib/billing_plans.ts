import { HOUSEHOLD_PLAN_CAPS } from "@solenne/constants";

export const BILLING_PLAN_VERSION = 1;

export const PLAN_CONFIG = {
	household: {
		emailCap: HOUSEHOLD_PLAN_CAPS.email,
		imageCap: HOUSEHOLD_PLAN_CAPS.image,
		aiCap: HOUSEHOLD_PLAN_CAPS.ai,
		partnerInvite: true,
	},
	comp: {
		emailCap: "unlimited",
		imageCap: "unlimited",
		aiCap: "unlimited",
		partnerInvite: true,
	},
	none: {
		emailCap: 0,
		imageCap: 0,
		aiCap: 0,
		partnerInvite: false,
	},
} as const;

export type BillingPlan = keyof typeof PLAN_CONFIG;
export type UsageCap = "unlimited" | number;
