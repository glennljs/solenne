"use node";

import { ConvexError } from "convex/values";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { ActionCtx } from "../../_generated/server";
import { refreshAccessToken, startWatch, stopWatch } from "./client";
import {
	asSourceId,
	STALE_SYNC_WINDOW_MS,
	WATCH_RENEWAL_WINDOW_MS,
} from "./config";
import { decryptRefreshToken } from "./crypto";
import { recordSyncFailure } from "./sync";

type SourceArgs = {
	sourceId: Id<"sources">;
};

export async function renewSourceWatchHandler(
	ctx: ActionCtx,
	args: SourceArgs,
): Promise<null> {
	const source = await ctx.runQuery(internal.gmail.getSourceById, {
		sourceId: args.sourceId,
	});
	if (!source || source.kind !== "gmail") return null;
	const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
		sourceId: args.sourceId,
	});
	if (!account || account.status !== "active") return null;
	const runId = await ctx.runMutation(internal.gmail_state.startSyncRun, {
		sourceId: args.sourceId,
		runType: "watchRenewal",
		trigger: "cron",
		startedAt: Date.now(),
	});
	try {
		const refreshToken = await decryptRefreshToken(
			account.encryptedRefreshToken,
			account.refreshTokenIv,
		);
		const accessToken = await refreshAccessToken(refreshToken);
		const watch = await startWatch(
			accessToken,
			account.ingestionMode,
			account.ingestionLabelId,
		);
		const now = Date.now();
		const watchExpirationAt = watch.expiration
			? Number(watch.expiration)
			: undefined;
		await ctx.runMutation(internal.gmail_state.patchAccount, {
			sourceId: args.sourceId,
			historyId: watch.historyId ?? account.historyId,
			watchExpirationAt,
			status: "active",
			nowTs: now,
		});
		await ctx.runMutation(internal.gmail.patchSourceState, {
			sourceId: args.sourceId,
			status: "active",
			watchExpirationAt,
			nowTs: now,
		});
		await ctx.runMutation(internal.gmail_state.finishSyncRun, {
			runId: runId as never,
			status: "completed",
			finishedAt: now,
		});
	} catch (error) {
		await recordSyncFailure(ctx, args.sourceId, runId as string, error);
	}
	return null;
}

export async function renewExpiringWatchesHandler(
	ctx: ActionCtx,
): Promise<null> {
	const accounts = await ctx.runQuery(
		internal.gmail_state.listExpiringAccounts,
		{
			beforeTs: Date.now() + WATCH_RENEWAL_WINDOW_MS,
			limit: 50,
		},
	);
	for (const account of accounts) {
		await ctx.scheduler.runAfter(0, internal.gmail_actions.renewSourceWatch, {
			sourceId: asSourceId(account.sourceId),
		});
	}
	return null;
}

export async function recoverStaleSourcesHandler(
	ctx: ActionCtx,
): Promise<null> {
	const accounts = await ctx.runQuery(
		internal.gmail_state.listAccountsByStatus,
		{
			status: "active",
			limit: 100,
		},
	);
	const cutoff = Date.now() - STALE_SYNC_WINDOW_MS;
	for (const account of accounts) {
		const staleAt = account.lastSuccessfulSyncAt ?? 0;
		if (staleAt > cutoff) continue;
		await ctx.scheduler.runAfter(
			0,
			internal.gmail_actions.processHistoryDelta,
			{
				sourceId: asSourceId(account.sourceId),
				trigger: "staleRecovery",
			},
		);
	}
	return null;
}

export async function pauseSourceHandler(
	ctx: ActionCtx,
	args: SourceArgs,
): Promise<null> {
	const source = await ctx.runQuery(internal.gmail.getAuthorizedSource, {
		sourceId: args.sourceId,
	});
	if (source.kind !== "gmail") {
		throw new ConvexError("Source is not a Gmail source");
	}
	const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
		sourceId: args.sourceId,
	});
	if (account) {
		const refreshToken = await decryptRefreshToken(
			account.encryptedRefreshToken,
			account.refreshTokenIv,
		);
		try {
			const accessToken = await refreshAccessToken(refreshToken);
			await stopWatch(accessToken);
		} catch {
			// Best-effort stop; local pause still applies.
		}
		await ctx.runMutation(internal.gmail_state.patchAccount, {
			sourceId: args.sourceId,
			status: "paused",
			nowTs: Date.now(),
		});
	}
	await ctx.runMutation(internal.gmail.patchSourceState, {
		sourceId: args.sourceId,
		status: "paused",
		nowTs: Date.now(),
	});
	return null;
}

export async function resumeSourceHandler(
	ctx: ActionCtx,
	args: SourceArgs,
): Promise<null> {
	const source = await ctx.runQuery(internal.gmail.getAuthorizedSource, {
		sourceId: args.sourceId,
	});
	if (source.kind !== "gmail") {
		throw new ConvexError("Source is not a Gmail source");
	}
	const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
		sourceId: args.sourceId,
	});
	if (!account) {
		throw new ConvexError("Gmail account state not found");
	}
	const refreshToken = await decryptRefreshToken(
		account.encryptedRefreshToken,
		account.refreshTokenIv,
	);
	const accessToken = await refreshAccessToken(refreshToken);
	const watch = await startWatch(
		accessToken,
		account.ingestionMode,
		account.ingestionLabelId,
	);
	const watchExpirationAt = watch.expiration
		? Number(watch.expiration)
		: undefined;
	const now = Date.now();
	await ctx.runMutation(internal.gmail_state.patchAccount, {
		sourceId: args.sourceId,
		status: "active",
		historyId: watch.historyId ?? account.historyId,
		watchExpirationAt,
		nowTs: now,
	});
	await ctx.runMutation(internal.gmail.patchSourceState, {
		sourceId: args.sourceId,
		status: "active",
		watchExpirationAt,
		nowTs: now,
	});
	await ctx.scheduler.runAfter(0, internal.gmail_actions.processHistoryDelta, {
		sourceId: args.sourceId,
		trigger: "manualResume",
	});
	return null;
}

export async function disconnectSourceHandler(
	ctx: ActionCtx,
	args: SourceArgs,
): Promise<null> {
	const source = await ctx.runQuery(internal.gmail.getAuthorizedSource, {
		sourceId: args.sourceId,
	});
	if (source.kind !== "gmail") {
		throw new ConvexError("Source is not a Gmail source");
	}
	const account = await ctx.runQuery(internal.gmail_state.getBySourceId, {
		sourceId: args.sourceId,
	});
	if (account) {
		const runId = await ctx.runMutation(internal.gmail_state.startSyncRun, {
			sourceId: args.sourceId,
			runType: "disconnect",
			trigger: "manual",
			startedAt: Date.now(),
		});
		try {
			const refreshToken = await decryptRefreshToken(
				account.encryptedRefreshToken,
				account.refreshTokenIv,
			);
			const accessToken = await refreshAccessToken(refreshToken);
			await stopWatch(accessToken);
		} catch {
			// Best-effort disconnect.
		}
		await ctx.runMutation(internal.gmail_state.removeAccount, {
			sourceId: args.sourceId,
		});
		await ctx.runMutation(internal.gmail_state.finishSyncRun, {
			runId: runId as never,
			status: "completed",
			finishedAt: Date.now(),
		});
	}
	await ctx.runMutation(internal.gmail.patchSourceState, {
		sourceId: args.sourceId,
		status: "paused",
		nowTs: Date.now(),
	});
	return null;
}
