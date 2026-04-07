"use node";

import { ConvexError } from "convex/values";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import {
	getMessage,
	HistoryExpiredError,
	listHistoryMessageIds,
	listInitialMessageIds,
	refreshAccessToken,
} from "./client";
import { INITIAL_SYNC_WINDOW_MS } from "./config";
import { decryptRefreshToken } from "./crypto";
import { parseMessage } from "./message_parsing";

function isInvalidGrant(error: unknown): boolean {
	return error instanceof Error && error.message.includes("invalid_grant");
}

async function recordSyncSuccess(
	ctx: ActionCtx,
	sourceId: Id<"sources">,
	runId: string,
	historyId: string | undefined,
	markInitialBackfill: boolean,
): Promise<void> {
	const now = Date.now();
	await ctx.runMutation(internal.gmail_state.patchAccount, {
		sourceId,
		status: "active",
		historyId,
		lastSuccessfulSyncAt: now,
		initialBackfillCompletedAt: markInitialBackfill ? now : undefined,
		lastError: "",
		lastErrorAt: now,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail.patchSourceState, {
		sourceId,
		status: "active",
		lastSyncedAt: now,
		lastError: "",
		lastErrorAt: now,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail_state.finishSyncRun, {
		runId: runId as never,
		status: "completed",
		finishedAt: now,
	});
}

export async function recordSyncFailure(
	ctx: ActionCtx,
	sourceId: Id<"sources">,
	runId: string,
	error: unknown,
): Promise<void> {
	const now = Date.now();
	const message = error instanceof Error ? error.message : String(error);
	const status = isInvalidGrant(error) ? "reauthRequired" : "error";
	await ctx.runMutation(internal.gmail_state.patchAccount, {
		sourceId,
		status,
		lastError: message,
		lastErrorAt: now,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail.patchSourceState, {
		sourceId,
		status: "error",
		lastError: message,
		lastErrorAt: now,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail_state.finishSyncRun, {
		runId: runId as never,
		status: "failed",
		finishedAt: now,
		errorMessage: message,
	});
}

export async function runSync(
	ctx: ActionCtx,
	sourceId: Id<"sources">,
	runType: "initialSync" | "historySync" | "recovery",
	trigger: string,
): Promise<void> {
	const source = await ctx.runQuery(internal.gmail.getSourceById, { sourceId });
	if (!source || source.kind !== "gmail") {
		throw new ConvexError("Gmail source not found");
	}
	const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
		sourceId,
	});
	if (!account) {
		throw new ConvexError("Gmail account state not found");
	}
	const now = Date.now();
	const runId = await ctx.runMutation(internal.gmail_state.startSyncRun, {
		sourceId,
		runType,
		trigger,
		startedAt: now,
	});
	await ctx.runMutation(internal.gmail_state.patchAccount, {
		sourceId,
		lastSyncAttemptAt: now,
		nowTs: now,
	});

	try {
		const refreshToken = await decryptRefreshToken(
			account.encryptedRefreshToken,
			account.refreshTokenIv,
		);
		const accessToken = await refreshAccessToken(refreshToken);
		let historyId = account.historyId;
		let messageIds: string[] = [];
		if (runType === "initialSync" || !account.historyId) {
			messageIds = await listInitialMessageIds(
				accessToken,
				account.ingestionMode,
				account.ingestionLabelId,
			);
		} else {
			const delta = await listHistoryMessageIds(
				accessToken,
				account.historyId,
				account.ingestionMode,
				account.ingestionLabelId,
			);
			messageIds = delta.ids;
			historyId = delta.historyId ?? historyId;
		}

		const cutoff = Date.now() - INITIAL_SYNC_WINDOW_MS;
		for (const externalMessageId of messageIds) {
			const fullMessage = await getMessage(accessToken, externalMessageId);
			const parsed = parseMessage(fullMessage);
			if (runType === "initialSync" && parsed.receivedAt < cutoff) {
				continue;
			}
			const messageId: Id<"messages"> = await ctx.runMutation(
				internal.gmail.upsertMessage,
				{
					householdId: source.householdId,
					sourceId,
					subject: parsed.subject,
					fromName: parsed.fromName,
					fromAddress: parsed.fromAddress,
					replyToAddress: parsed.replyToAddress,
					toAddresses: parsed.toAddresses,
					ccAddresses: parsed.ccAddresses,
					externalMessageId: parsed.externalMessageId,
					externalThreadId: parsed.externalThreadId,
					snippet: parsed.snippet,
					normalizedText: parsed.normalizedText,
					normalizedHtml: parsed.normalizedHtml,
					contentTruncated: parsed.contentTruncated,
					hasAttachments: parsed.hasAttachments,
					attachmentCount: parsed.attachmentCount,
					sentAt: parsed.sentAt,
					sentAtOffsetMinutes: parsed.sentAtOffsetMinutes,
					receivedAt: parsed.receivedAt,
					processedAt: undefined,
				},
			);
			await ctx.runMutation(internal.ingestion.onMessageIngested, {
				messageId,
			});
		}

		await recordSyncSuccess(
			ctx,
			sourceId,
			runId as string,
			historyId,
			runType === "initialSync",
		);
	} catch (error) {
		if (error instanceof HistoryExpiredError && runType !== "initialSync") {
			await recordSyncFailure(ctx, sourceId, runId as string, error);
			await runSync(ctx, sourceId, "initialSync", `${trigger}:historyExpired`);
			return;
		}
		await recordSyncFailure(ctx, sourceId, runId as string, error);
		throw error;
	}
}
