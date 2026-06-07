import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, mutation } from "./_generated/server";

const COMPLETE_REGISTRATION = "CompleteRegistration";
const DEFAULT_GRAPH_API_VERSION = "v25.0";
const SEND_LOCK_TIMEOUT_MS = 2 * 60 * 1000;

type ReserveReason =
	| "not_authenticated"
	| "user_not_found"
	| "start_gate_missing"
	| "start_gate_invalid"
	| "created_before_start_gate"
	| "already_sent"
	| "send_in_progress";
type SendReason =
	| "not_authenticated"
	| "event_not_found"
	| "already_sent"
	| "not_event_owner"
	| "missing_env"
	| "request_failed"
	| "send_in_progress";
type PreparedCompleteRegistrationSend =
	| {
			send: true;
			eventId: string;
			eventName: typeof COMPLETE_REGISTRATION;
			eventTimeMs: number;
			userId: Id<"users">;
			email?: string;
	  }
	| {
			send: false;
			reason: SendReason;
	  };
type SendCompleteRegistrationResult =
	| { sent: true }
	| { sent: false; reason: SendReason };

const reserveReason = v.union(
	v.literal("not_authenticated"),
	v.literal("user_not_found"),
	v.literal("start_gate_missing"),
	v.literal("start_gate_invalid"),
	v.literal("created_before_start_gate"),
	v.literal("already_sent"),
	v.literal("send_in_progress"),
);
const sendReason = v.union(
	v.literal("not_authenticated"),
	v.literal("event_not_found"),
	v.literal("already_sent"),
	v.literal("not_event_owner"),
	v.literal("missing_env"),
	v.literal("request_failed"),
	v.literal("send_in_progress"),
);

type CompleteRegistrationPayload = {
	data: [
		{
			event_name: typeof COMPLETE_REGISTRATION;
			event_time: number;
			action_source: "website";
			event_id: string;
			event_source_url?: string;
			user_data: Record<string, string | string[]>;
		},
	];
	test_event_code?: string;
};

function reserveEligible(eventId: string) {
	return { eligible: true as const, eventId };
}

function reserveIneligible(reason: ReserveReason) {
	return { eligible: false as const, reason };
}

function sendSucceeded() {
	return { sent: true as const };
}

function sendFailed(reason: SendReason) {
	return { sent: false as const, reason };
}

function cleanOptional(value: string | undefined) {
	const trimmed = value?.trim();
	return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function getGraphApiVersion() {
	const configured = cleanOptional(process.env.META_GRAPH_API_VERSION);
	return configured && /^v\d+\.\d+$/.test(configured)
		? configured
		: DEFAULT_GRAPH_API_VERSION;
}

function getConversionStartAtMs() {
	const raw = cleanOptional(process.env.META_CONVERSION_START_AT_MS);
	if (!raw) return { ok: false as const, reason: "start_gate_missing" as const };
	const value = Number(raw);
	if (!Number.isFinite(value) || value < 0) {
		return { ok: false as const, reason: "start_gate_invalid" as const };
	}
	return { ok: true as const, value };
}

function normalizeEmail(email: string | undefined) {
	return cleanOptional(email)?.toLowerCase();
}

async function sha256Hex(value: string) {
	const data = new TextEncoder().encode(value);
	const digest = await crypto.subtle.digest("SHA-256", data);
	return [...new Uint8Array(digest)]
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");
}

export async function buildCompleteRegistrationPayload(args: {
	eventId: string;
	eventTimeMs: number;
	eventSourceUrl?: string;
	fbp?: string;
	fbc?: string;
	userAgent?: string;
	email?: string;
	userId: Id<"users">;
	testEventCode?: string;
}): Promise<CompleteRegistrationPayload> {
	const userData: Record<string, string | string[]> = {
		external_id: [await sha256Hex(String(args.userId))],
	};
	const email = normalizeEmail(args.email);
	if (email) {
		userData.em = [await sha256Hex(email)];
	}
	const fbp = cleanOptional(args.fbp);
	if (fbp) userData.fbp = fbp;
	const fbc = cleanOptional(args.fbc);
	if (fbc) userData.fbc = fbc;
	const userAgent = cleanOptional(args.userAgent);
	if (userAgent) userData.client_user_agent = userAgent;

	const event: CompleteRegistrationPayload["data"][number] = {
		event_name: COMPLETE_REGISTRATION,
		event_time: Math.floor(args.eventTimeMs / 1000),
		action_source: "website",
		event_id: args.eventId,
		user_data: userData,
	};
	const eventSourceUrl = cleanOptional(args.eventSourceUrl);
	if (eventSourceUrl) {
		event.event_source_url = eventSourceUrl;
	}

	const payload: CompleteRegistrationPayload = { data: [event] };
	const testEventCode = cleanOptional(args.testEventCode);
	if (testEventCode) {
		payload.test_event_code = testEventCode;
	}
	return payload;
}

export const reserveCompleteRegistration = mutation({
	args: {},
	returns: v.union(
		v.object({
			eligible: v.literal(true),
			eventId: v.string(),
		}),
		v.object({
			eligible: v.literal(false),
			reason: reserveReason,
		}),
	),
	handler: async (ctx) => {
		const userId = await getAuthUserId(ctx);
		if (userId === null) {
			return reserveIneligible("not_authenticated");
		}

		const user = await ctx.db.get(userId);
		if (!user) {
			return reserveIneligible("user_not_found");
		}

		const startGate = getConversionStartAtMs();
		if (!startGate.ok) {
			return reserveIneligible(startGate.reason);
		}

		const userCreatedAt = user.createdAt ?? user._creationTime;
		if (userCreatedAt < startGate.value) {
			return reserveIneligible("created_before_start_gate");
		}

		const existing = await ctx.db
			.query("metaConversionEvents")
			.withIndex("by_userId_and_eventName", (query) =>
				query.eq("userId", userId).eq("eventName", COMPLETE_REGISTRATION),
			)
			.unique();

		if (existing) {
			if (existing.status === "sent") {
				return reserveIneligible("already_sent");
			}
			if (
				existing.status === "sending" &&
				Date.now() - existing.updatedAt < SEND_LOCK_TIMEOUT_MS
			) {
				return reserveIneligible("send_in_progress");
			}
			return reserveEligible(existing.eventId);
		}

		const now = Date.now();
		const eventId = crypto.randomUUID();
		await ctx.db.insert("metaConversionEvents", {
			userId,
			eventName: COMPLETE_REGISTRATION,
			eventId,
			status: "reserved",
			attempts: 0,
			createdAt: now,
			updatedAt: now,
		});
		return reserveEligible(eventId);
	},
});

export const sendCompleteRegistration = action({
	args: {
		eventId: v.string(),
		eventSourceUrl: v.optional(v.string()),
		fbp: v.optional(v.string()),
		fbc: v.optional(v.string()),
		userAgent: v.optional(v.string()),
	},
	returns: v.union(
		v.object({ sent: v.literal(true) }),
		v.object({
			sent: v.literal(false),
			reason: sendReason,
		}),
	),
	handler: async (ctx, args): Promise<SendCompleteRegistrationResult> => {
		const userId = await getAuthUserId(ctx);
		if (userId === null) {
			return sendFailed("not_authenticated");
		}

		const prepared: PreparedCompleteRegistrationSend = await ctx.runMutation(
			internal.meta_conversions_internal.prepareCompleteRegistrationSend,
			{
				userId,
				eventId: args.eventId,
			},
		);
		if (!prepared.send) {
			return sendFailed(prepared.reason);
		}

		const pixelId = cleanOptional(process.env.META_PIXEL_ID);
		const accessToken = cleanOptional(
			process.env.META_CONVERSIONS_API_ACCESS_TOKEN,
		);
		if (!pixelId || !accessToken) {
			await ctx.runMutation(
				internal.meta_conversions_internal.markCompleteRegistrationFailed,
				{
					userId,
					eventId: args.eventId,
					error: "missing_env",
				},
			);
			return sendFailed("missing_env");
		}

		const payload = await buildCompleteRegistrationPayload({
			eventId: prepared.eventId,
			eventTimeMs: prepared.eventTimeMs,
			eventSourceUrl: args.eventSourceUrl,
			fbp: args.fbp,
			fbc: args.fbc,
			userAgent: args.userAgent,
			email: prepared.email,
			userId: prepared.userId,
			testEventCode: process.env.META_TEST_EVENT_CODE,
		});

		const url = new URL(
			`https://graph.facebook.com/${getGraphApiVersion()}/${encodeURIComponent(pixelId)}/events`,
		);
		url.searchParams.set("access_token", accessToken);

		try {
			const response = await fetch(url.toString(), {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(payload),
			});

			if (!response.ok) {
				const responseText = await response.text();
				await ctx.runMutation(
					internal.meta_conversions_internal.markCompleteRegistrationFailed,
					{
						userId,
						eventId: args.eventId,
						error: `status_${response.status}:${responseText.slice(0, 300)}`,
					},
				);
				console.warn("[meta-conversions] send rejected", {
					status: response.status,
					eventName: COMPLETE_REGISTRATION,
				});
				return sendFailed("request_failed");
			}

			await ctx.runMutation(
				internal.meta_conversions_internal.markCompleteRegistrationSent,
				{
					userId,
					eventId: args.eventId,
				},
			);
			return sendSucceeded();
		} catch (error) {
			await ctx.runMutation(
				internal.meta_conversions_internal.markCompleteRegistrationFailed,
				{
					userId,
					eventId: args.eventId,
					error: error instanceof Error ? error.message : "request_failed",
				},
			);
			console.warn("[meta-conversions] send failed", {
				eventName: COMPLETE_REGISTRATION,
			});
			return sendFailed("request_failed");
		}
	},
});
