"use node";

import { ConvexError } from "convex/values";
import { internal } from "../../_generated/api";
import type { ActionCtx } from "../../_generated/server";
import { verifyPubSubJwt } from "./client";

type HandlePubSubPushArgs = {
	authorizationHeader?: string;
	body: string;
};

export async function handlePubSubPushHandler(
	ctx: ActionCtx,
	args: HandlePubSubPushArgs,
): Promise<{ accepted: boolean; duplicate: boolean }> {
	await verifyPubSubJwt(args.authorizationHeader);
	const envelope = JSON.parse(args.body) as {
		message?: {
			data?: string;
			messageId?: string;
		};
	};
	const deliveryId = envelope.message?.messageId;
	const data = envelope.message?.data;
	if (!deliveryId || !data) {
		throw new ConvexError("Invalid Pub/Sub payload");
	}
	const payload = JSON.parse(Buffer.from(data, "base64").toString("utf8")) as {
		emailAddress?: string;
		historyId?: string;
	};
	if (!payload.emailAddress || !payload.historyId) {
		throw new ConvexError("Invalid Gmail push payload");
	}
	const account = await ctx.runQuery(internal.gmail_state.getByGoogleEmail, {
		googleEmail: payload.emailAddress.trim().toLowerCase(),
	});
	if (!account) {
		return { accepted: true, duplicate: false };
	}
	const accepted = await ctx.runMutation(
		internal.gmail_state.recordNotificationReceipt,
		{
			deliveryId,
			sourceId: account.sourceId,
			historyId: payload.historyId,
			receivedAt: Date.now(),
		},
	);
	if (!accepted) {
		return { accepted: true, duplicate: true };
	}
	await ctx.runMutation(internal.gmail_state.patchAccount, {
		sourceId: account.sourceId,
		lastNotificationAt: Date.now(),
		nowTs: Date.now(),
	});
	await ctx.scheduler.runAfter(0, internal.gmail_actions.processHistoryDelta, {
		sourceId: account.sourceId,
		trigger: "pubsub",
	});
	return { accepted: true, duplicate: false };
}
