export const BILLING_PLAN_VERSION = 1;

export const PLAN_CONFIG = {
	household: {
		emailCap: 250,
		imageCap: 75,
		aiCap: 250,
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
