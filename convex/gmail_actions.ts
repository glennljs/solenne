"use node";

import { v } from "convex/values";
import { action, internalAction } from "./_generated/server";
import {
	beginConnectHandler,
	completeOAuthCallbackHandler,
} from "./lib/gmail/oauth";
import { handlePubSubPushHandler } from "./lib/gmail/push";
import {
	disconnectSourceHandler,
	pauseSourceHandler,
	recoverStaleSourcesHandler,
	renewExpiringWatchesHandler,
	renewSourceWatchHandler,
	resumeSourceHandler,
} from "./lib/gmail/source_controls";
import { runSync } from "./lib/gmail/sync";

export const beginConnect = action({
	args: {
		householdId: v.id("households"),
		redirectTo: v.optional(v.string()),
	},
	returns: v.object({ authUrl: v.string() }),
	handler: beginConnectHandler,
});

export const completeOAuthCallback = internalAction({
	args: { code: v.string(), state: v.string() },
	returns: v.object({ redirectUrl: v.string() }),
	handler: completeOAuthCallbackHandler,
});

export const runInitialSync = internalAction({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: async (ctx, args) => {
		await runSync(ctx, args.sourceId, "initialSync", "oauthCallback");
		return null;
	},
});

export const processHistoryDelta = internalAction({
	args: { sourceId: v.id("sources"), trigger: v.string() },
	returns: v.null(),
	handler: async (ctx, args) => {
		await runSync(ctx, args.sourceId, "historySync", args.trigger);
		return null;
	},
});

export const renewSourceWatch = internalAction({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: renewSourceWatchHandler,
});

export const renewExpiringWatches = internalAction({
	args: {},
	returns: v.null(),
	handler: renewExpiringWatchesHandler,
});

export const recoverStaleSources = internalAction({
	args: {},
	returns: v.null(),
	handler: recoverStaleSourcesHandler,
});

export const handlePubSubPush = internalAction({
	args: {
		authorizationHeader: v.optional(v.string()),
		body: v.string(),
	},
	returns: v.object({ accepted: v.boolean(), duplicate: v.boolean() }),
	handler: handlePubSubPushHandler,
});

export const pauseSource = action({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: pauseSourceHandler,
});

export const resumeSource = action({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: resumeSourceHandler,
});

export const disconnectSource = action({
	args: { sourceId: v.id("sources") },
	returns: v.null(),
	handler: disconnectSourceHandler,
});
