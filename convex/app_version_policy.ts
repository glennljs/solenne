import { v } from "convex/values";
import { query } from "./_generated/server";
import { buildAppVersionPolicyResponse } from "./lib/app_version_policy";

const appVersionPlatformValidator = v.union(
	v.literal("ios"),
	v.literal("android"),
	v.literal("unknown"),
);

const appVersionPolicyResponseValidator = v.object({
	platform: appVersionPlatformValidator,
	current: v.object({
		appVersion: v.union(v.string(), v.null()),
		buildNumber: v.union(v.string(), v.null()),
	}),
	minimum: v.object({
		appVersion: v.union(v.string(), v.null()),
	}),
	update: v.object({
		required: v.boolean(),
		message: v.string(),
		storeUrl: v.union(v.string(), v.null()),
	}),
});

export const get = query({
	args: {
		platform: appVersionPlatformValidator,
		appVersion: v.optional(v.string()),
		buildNumber: v.optional(v.string()),
	},
	returns: appVersionPolicyResponseValidator,
	handler: (_ctx, args) =>
		buildAppVersionPolicyResponse({
			platform: args.platform,
			appVersion: args.appVersion,
			buildNumber: args.buildNumber,
		}),
});
