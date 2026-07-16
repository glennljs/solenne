import { Resend } from "@convex-dev/resend";
import {
	DAY_MS,
	DEFAULT_REMINDER_HOUR,
	MARKETING_PRIVACY_URL,
	WEB_APP_URL,
} from "@solenne/constants";
import { ConvexError, v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	type ActionCtx,
	env,
	internalAction,
	internalMutation,
	type MutationCtx,
	mutation,
	type QueryCtx,
	query,
} from "./_generated/server";
import { isOnboardingRecoveryEmailEnabled } from "./billing";
import { FORWARDING_SOURCE_KIND } from "./forwarding";
import { normalizeActionability } from "./lib/actionability";
import {
	getGlennEmail,
	getGlennFromAddress,
	getNoreplyFromAddress,
	getSupportEmail,
} from "./lib/email_config";
import { requireUser } from "./lib/helpers";
import {
	type EmailItemRow,
	renderNotificationEmail,
} from "./lib/notification_email_templates";

const resend = new Resend(components.resend, { testMode: false });

const MAX_QUEUE_BATCH = 20;
const MAX_METADATA_ITEMS = 25;

const notificationType = v.union(
	v.literal("invite"),
	v.literal("welcome"),
	v.literal("inviteAccepted"),
	v.literal("ingestionReceipt"),
	v.literal("previewReceipt"),
	v.literal("onboardingRecovery"),
	v.literal("assignmentAlert"),
	v.literal("dueReminder"),
	v.literal("weeklyDigest"),
	v.literal("testPush"),
);
const notificationMetadata = v.object({
	acceptUrl: v.optional(v.string()),
	appUrl: v.optional(v.string()),
	candidateIds: v.optional(v.array(v.id("extractionCandidates"))),
	candidateTitles: v.optional(v.array(v.string())),
	dueReminderKind: v.optional(
		v.union(
			v.literal("dueTomorrow"),
			v.literal("dueToday"),
			v.literal("overdue"),
			v.literal("summary"),
		),
	),
	email: v.optional(v.string()),
	firstName: v.optional(v.string()),
	forwardingAddress: v.optional(v.string()),
	householdName: v.optional(v.string()),
	inviterName: v.optional(v.string()),
	itemIds: v.optional(v.array(v.id("items"))),
	itemTitle: v.optional(v.string()),
	itemTitles: v.optional(v.array(v.string())),
	messageSubjects: v.optional(v.array(v.string())),
	outcome: v.optional(v.union(v.literal("noCandidates"), v.literal("failed"))),
	recipientName: v.optional(v.string()),
	reviewCount: v.optional(v.number()),
	totalCount: v.optional(v.number()),
});
const pushDevicePlatformValidator = v.union(
	v.literal("ios"),
	v.literal("android"),
	v.literal("unknown"),
);

type NotificationType = Doc<"notificationEvents">["type"];
type NotificationMetadata = Doc<"notificationEvents">["metadata"];
type CanceledReason = NonNullable<Doc<"notificationEvents">["canceledReason"]>;

type Recipient = {
	userId?: Id<"users">;
	email: string;
	name?: string;
};

type PushContent = {
	title: string;
	body: string;
	path: string;
};

type EnqueueArgs = {
	type: NotificationType;
	idempotencyKey: string;
	householdId?: Id<"households">;
	userId?: Id<"users">;
	actorUserId?: Id<"users">;
	itemId?: Id<"items">;
	messageId?: Id<"messages">;
	candidateId?: Id<"extractionCandidates">;
	inviteId?: Id<"invites">;
	metadata: NotificationMetadata;
	coalesceUntil?: number;
	pushOnly?: boolean;
};

function getSiteUrl() {
	return env.SITE_URL ?? WEB_APP_URL;
}

function getAppUrl(path = "/") {
	return new URL(path, getSiteUrl()).toString();
}

function getWelcomeFromAddress() {
	return getGlennFromAddress();
}

function getDefaultFromAddress() {
	return getNoreplyFromAddress();
}

function fromAddressFor(type: NotificationType) {
	return type === "welcome" ? getWelcomeFromAddress() : getDefaultFromAddress();
}

function getReplyTo(type: NotificationType): string[] {
	if (type === "welcome") {
		return [getGlennEmail()];
	}
	return [getSupportEmail()];
}

function isTransactional(type: NotificationType) {
	return type === "invite" || type === "welcome" || type === "inviteAccepted";
}

function formatEmailDate(
	timestamp: number,
	allDay: boolean,
	timezone: string,
): string {
	const options: Intl.DateTimeFormatOptions = allDay
		? {
				weekday: "short",
				month: "short",
				day: "numeric",
				timeZone: timezone,
			}
		: {
				weekday: "short",
				month: "short",
				day: "numeric",
				hour: "numeric",
				minute: "2-digit",
				timeZone: timezone,
			};
	try {
		return new Intl.DateTimeFormat("en-US", options).format(
			new Date(timestamp),
		);
	} catch {
		return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" })
			.format(new Date(timestamp))
			.concat(" UTC");
	}
}

function buildItemMeta(
	item: {
		dueAt?: number;
		startAt?: number;
		allDay?: boolean;
	},
	timezone: string,
	ownerName?: string,
): string | undefined {
	const parts: string[] = [];
	const ts = item.dueAt ?? item.startAt;
	if (typeof ts === "number") {
		parts.push(formatEmailDate(ts, Boolean(item.allDay), timezone));
	}
	if (ownerName) parts.push(ownerName);
	return parts.length === 0 ? undefined : parts.join(" · ");
}

async function buildItemRows(
	ctx: MutationCtx,
	event: Doc<"notificationEvents">,
): Promise<EmailItemRow[] | undefined> {
	const householdId = event.householdId;
	const household = householdId ? await ctx.db.get(householdId) : null;
	const timezone = household?.timezone || "UTC";

	if (event.type === "assignmentAlert" && event.itemId) {
		const item = await ctx.db.get(event.itemId);
		if (!item) return undefined;
		const ownerName = item.ownerUserId
			? (await ctx.db.get(item.ownerUserId))?.name
			: undefined;
		return [
			{ title: item.title, meta: buildItemMeta(item, timezone, ownerName) },
		];
	}

	const itemIds = event.metadata.itemIds;
	if (itemIds && itemIds.length > 0) {
		const items = (
			await Promise.all(itemIds.map((id) => ctx.db.get(id)))
		).filter((doc): doc is Doc<"items"> => doc !== null);
		const ownerIds = Array.from(
			new Set(
				items
					.map((item) => item.ownerUserId)
					.filter((id): id is Id<"users"> => Boolean(id)),
			),
		);
		const ownerNameById = new Map<Id<"users">, string>();
		await Promise.all(
			ownerIds.map(async (id) => {
				const owner = await ctx.db.get(id);
				if (owner?.name) ownerNameById.set(id, owner.name);
			}),
		);
		return items.slice(0, MAX_METADATA_ITEMS).map((item) => ({
			title: item.title,
			meta: buildItemMeta(
				item,
				timezone,
				item.ownerUserId ? ownerNameById.get(item.ownerUserId) : undefined,
			),
		}));
	}

	const candidateIds = event.metadata.candidateIds;
	if (candidateIds && candidateIds.length > 0) {
		const candidates = (
			await Promise.all(candidateIds.map((id) => ctx.db.get(id)))
		).filter((doc): doc is Doc<"extractionCandidates"> => doc !== null);
		return candidates.slice(0, MAX_METADATA_ITEMS).map((candidate) => ({
			title: candidate.title,
			meta: buildItemMeta(candidate, timezone),
		}));
	}

	return undefined;
}

function summarizeTitles(titles: string[] | undefined, fallback: string) {
	const unique = uniqueStrings(titles, 2);
	if (unique.length === 0) return fallback;
	if (unique.length === 1) return unique[0];
	return `${unique[0]} and ${unique.length - 1} more`;
}

function buildEmailDetailPath(messageId: Id<"messages"> | undefined) {
	if (!messageId) return "/emails";
	return `/emails/${encodeURIComponent(messageId)}?from=inbox`;
}

function buildInboxItemPath(itemId: Id<"items"> | undefined) {
	if (!itemId) return "/inbox";
	return `/inbox?itemId=${encodeURIComponent(itemId)}`;
}

export function buildPushContent(
	event: Doc<"notificationEvents">,
	householdName?: string,
): PushContent {
	const householdLabel =
		event.metadata.householdName ?? householdName ?? "your household";

	if (event.type === "ingestionReceipt") {
		const count =
			event.metadata.reviewCount ?? event.metadata.candidateIds?.length ?? 0;
		const title = count > 0 ? "New items to review" : "Email processed";
		const body =
			count > 0
				? `${count} ${count === 1 ? "item needs" : "items need"} review in ${householdLabel}.`
				: `Solenne processed a forwarded email for ${householdLabel}.`;
		return { title, body, path: buildEmailDetailPath(event.messageId) };
	}

	if (event.type === "assignmentAlert") {
		return {
			title: "Assigned to you",
			body: summarizeTitles(
				event.metadata.itemTitle
					? [event.metadata.itemTitle]
					: event.metadata.itemTitles,
				"An item was assigned to you.",
			),
			path: buildInboxItemPath(event.itemId),
		};
	}

	const singleDueItemId =
		event.metadata.itemIds?.length === 1
			? event.metadata.itemIds[0]
			: undefined;
	if (event.type === "dueReminder") {
		return {
			title: "Due reminder",
			body: summarizeTitles(
				event.metadata.itemTitles,
				"You have items due soon or overdue.",
			),
			path: buildInboxItemPath(singleDueItemId),
		};
	}

	if (event.type === "weeklyDigest") {
		return {
			title: "Weekly digest",
			body: summarizeTitles(
				event.metadata.itemTitles,
				"Your weekly Solenne recap is ready.",
			),
			path: "/inbox",
		};
	}

	if (event.type === "testPush") {
		return {
			title: "Solenne test notification",
			body: "Push notifications are working on this device.",
			path: "/settings/notifications",
		};
	}

	if (event.type === "inviteAccepted") {
		return {
			title: "Invite accepted",
			body: `${event.metadata.recipientName ?? "A household member"} joined ${householdLabel}.`,
			path: "/settings/household",
		};
	}

	return {
		title: "Solenne",
		body: "You have a new household update.",
		path: "/inbox",
	};
}

function isNonTransactionalPaused() {
	return env.NON_TRANSACTIONAL_EMAILS_DISABLED === "true";
}

function uniqueStrings(
	values: string[] | undefined,
	limit = MAX_METADATA_ITEMS,
) {
	return Array.from(
		new Set((values ?? []).map((value) => value.trim()).filter(Boolean)),
	).slice(0, limit);
}

function uniqueIds<T extends string>(
	values: T[] | undefined,
	limit = MAX_METADATA_ITEMS,
) {
	return Array.from(new Set(values ?? [])).slice(0, limit);
}

async function getHouseholdName(
	ctx: QueryCtx | MutationCtx,
	householdId?: Id<"households">,
) {
	if (!householdId) return undefined;
	const household = await ctx.db.get(householdId);
	return household?.name;
}

async function getUserRecipient(
	ctx: QueryCtx | MutationCtx,
	userId: Id<"users">,
): Promise<Recipient | null> {
	const user = await ctx.db.get(userId);
	if (!user?.email) return null;
	return {
		userId,
		email: user.email,
		name: user.name,
	};
}

async function getActiveMembers(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
) {
	return await ctx.db
		.query("householdMembers")
		.withIndex("by_householdId_and_status", (q) =>
			q.eq("householdId", householdId).eq("status", "active"),
		)
		.take(100);
}

async function getActiveMemberRecipients(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
	role?: "owner",
): Promise<Recipient[]> {
	const members = await getActiveMembers(ctx, householdId);
	const recipients: Recipient[] = [];
	for (const member of members) {
		if (role && member.role !== role) continue;
		const user = await ctx.db.get(member.userId);
		const email = user?.email ?? member.userEmail;
		if (!email) continue;
		recipients.push({
			userId: member.userId,
			email,
			name: user?.name ?? member.userName,
		});
	}
	return recipients;
}

function dedupeRecipients(recipients: Recipient[]) {
	const seen = new Set<string>();
	const deduped: Recipient[] = [];
	for (const recipient of recipients) {
		const key = recipient.userId ?? recipient.email.toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		deduped.push(recipient);
	}
	return deduped;
}

async function getPrefs(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households"> | undefined,
	userId: Id<"users">,
) {
	if (householdId) {
		const prefs = await ctx.db
			.query("notificationPrefs")
			.withIndex("by_householdId_and_userId", (q) =>
				q.eq("householdId", householdId).eq("userId", userId),
			)
			.unique();
		if (prefs) return prefs;
	}
	const [prefs] = await ctx.db
		.query("notificationPrefs")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.take(1);
	return prefs ?? null;
}

function defaultPrefs() {
	return {
		emailEnabled: true,
		pushEnabled: false,
		digestEnabled: true,
		dueSoonEnabled: true,
		ingestionReceiptEnabled: true,
		assignmentAlertEnabled: false,
		reminderHour: DEFAULT_REMINDER_HOUR,
	};
}

function reminderHourOf(prefs: { reminderHour?: number } | null | undefined) {
	const hour = prefs?.reminderHour;
	return typeof hour === "number" &&
		Number.isInteger(hour) &&
		hour >= 0 &&
		hour <= 23
		? hour
		: DEFAULT_REMINDER_HOUR;
}

function normalizePrefs(
	prefs: Doc<"notificationPrefs"> | ReturnType<typeof defaultPrefs>,
) {
	return {
		...prefs,
		emailEnabled: prefs.emailEnabled,
		pushEnabled: "pushEnabled" in prefs ? prefs.pushEnabled : false,
		digestEnabled: prefs.digestEnabled,
		dueSoonEnabled: prefs.dueSoonEnabled,
		ingestionReceiptEnabled: prefs.ingestionReceiptEnabled ?? true,
		assignmentAlertEnabled: prefs.assignmentAlertEnabled ?? false,
		reminderHour: reminderHourOf(prefs),
	};
}

async function pushAllowedByPrefs(
	ctx: QueryCtx | MutationCtx,
	event: Doc<"notificationEvents">,
	recipient: Recipient,
) {
	if (!recipient.userId) return false;
	if (event.type === "invite" || event.type === "welcome") return false;
	if (event.type === "weeklyDigest") return false;
	const prefs =
		(await getPrefs(ctx, event.householdId, recipient.userId)) ??
		defaultPrefs();
	if (!prefs.pushEnabled) return false;
	if (event.type === "testPush") return true;
	if (event.transactional) return true;
	if (event.type === "dueReminder") return prefs.dueSoonEnabled;
	if (
		event.type === "ingestionReceipt" ||
		event.type === "previewReceipt" ||
		event.type === "onboardingRecovery"
	) {
		return prefs.ingestionReceiptEnabled ?? true;
	}
	if (event.type === "assignmentAlert") {
		return prefs.assignmentAlertEnabled ?? false;
	}
	return true;
}

async function getEnabledPushDevices(
	ctx: QueryCtx | MutationCtx,
	userId: Id<"users">,
) {
	return await ctx.db
		.query("pushDevices")
		.withIndex("by_userId_and_enabled", (q) =>
			q.eq("userId", userId).eq("enabled", true),
		)
		.take(20);
}

async function emailAllowedByPrefs(
	ctx: QueryCtx | MutationCtx,
	event: Doc<"notificationEvents">,
	recipient: Recipient,
) {
	if (event.type === "testPush") return false;
	if (event.pushOnly) return false;
	if (event.transactional || !recipient.userId) return true;
	const prefs =
		(await getPrefs(ctx, event.householdId, recipient.userId)) ??
		defaultPrefs();
	if (!prefs.emailEnabled) return false;
	if (event.type === "weeklyDigest") return prefs.digestEnabled;
	if (event.type === "dueReminder") return prefs.dueSoonEnabled;
	if (
		event.type === "ingestionReceipt" ||
		event.type === "previewReceipt" ||
		event.type === "onboardingRecovery"
	) {
		return prefs.ingestionReceiptEnabled ?? true;
	}
	if (event.type === "assignmentAlert") {
		return prefs.assignmentAlertEnabled ?? false;
	}
	return true;
}

async function resolveRecipients(
	ctx: QueryCtx | MutationCtx,
	event: Doc<"notificationEvents">,
): Promise<Recipient[]> {
	if (event.type === "invite") {
		const email = event.metadata.email;
		return email ? [{ email }] : [];
	}
	if (
		event.type === "welcome" ||
		event.type === "weeklyDigest" ||
		event.type === "ingestionReceipt" ||
		event.type === "previewReceipt" ||
		event.type === "onboardingRecovery" ||
		event.type === "testPush"
	) {
		return event.userId
			? dedupeRecipients(
					[await getUserRecipient(ctx, event.userId)].filter(
						(recipient): recipient is Recipient => recipient !== null,
					),
				)
			: [];
	}
	if (event.type === "inviteAccepted") {
		if (event.inviteId) {
			const invite = await ctx.db.get(event.inviteId);
			if (invite) {
				const inviter = await getUserRecipient(ctx, invite.createdBy);
				if (inviter) return [inviter];
			}
		}
		return event.householdId
			? getActiveMemberRecipients(ctx, event.householdId, "owner")
			: [];
	}
	if (event.type === "assignmentAlert") {
		if (event.userId) {
			const recipient = await getUserRecipient(ctx, event.userId);
			return recipient ? [recipient] : [];
		}
		if (!event.itemId) return [];
		const item = await ctx.db.get(event.itemId);
		if (!item?.ownerUserId) return [];
		const recipient = await getUserRecipient(ctx, item.ownerUserId);
		return recipient ? [recipient] : [];
	}
	if (event.type === "dueReminder") {
		if (!event.userId) return [];
		const recipient = await getUserRecipient(ctx, event.userId);
		return recipient ? [recipient] : [];
	}
	if (!event.householdId) return [];
	const owners = await getActiveMemberRecipients(
		ctx,
		event.householdId,
		"owner",
	);
	return owners.length > 0
		? owners
		: getActiveMemberRecipients(ctx, event.householdId);
}

function mergeCandidateMetadata(
	current: NotificationMetadata,
	next: NotificationMetadata,
): NotificationMetadata {
	const candidateIds = uniqueIds([
		...(current.candidateIds ?? []),
		...(next.candidateIds ?? []),
	]);
	const candidateTitles = uniqueStrings([
		...(current.candidateTitles ?? []),
		...(next.candidateTitles ?? []),
	]);
	const messageSubjects = uniqueStrings([
		...(current.messageSubjects ?? []),
		...(next.messageSubjects ?? []),
	]);
	const increment = next.reviewCount ?? next.candidateIds?.length ?? 1;
	return {
		...current,
		...next,
		candidateIds,
		candidateTitles,
		messageSubjects,
		reviewCount:
			(current.reviewCount ?? current.candidateIds?.length ?? 0) + increment,
		totalCount:
			(current.totalCount ?? current.candidateIds?.length ?? 0) + increment,
	};
}

async function enqueueNotification(
	ctx: MutationCtx,
	args: EnqueueArgs,
): Promise<Id<"notificationEvents">> {
	if (!args.idempotencyKey.trim()) {
		throw new ConvexError("Notification idempotencyKey is required");
	}
	const existing = await ctx.db
		.query("notificationEvents")
		.withIndex("by_idempotencyKey", (q) =>
			q.eq("idempotencyKey", args.idempotencyKey),
		)
		.unique();
	const now = Date.now();
	if (existing) {
		if (
			existing.type === "ingestionReceipt" &&
			existing.status === "coalescing"
		) {
			await ctx.db.patch(existing._id, {
				metadata: mergeCandidateMetadata(existing.metadata, args.metadata),
				updatedAt: now,
			});
		}
		return existing._id;
	}
	const coalescing =
		args.coalesceUntil !== undefined && args.coalesceUntil > now;
	return await ctx.db.insert("notificationEvents", {
		type: args.type,
		status: coalescing ? "coalescing" : "pending",
		idempotencyKey: args.idempotencyKey,
		transactional: isTransactional(args.type),
		pushOnly: args.pushOnly,
		householdId: args.householdId,
		userId: args.userId,
		actorUserId: args.actorUserId,
		itemId: args.itemId,
		messageId: args.messageId,
		candidateId: args.candidateId,
		inviteId: args.inviteId,
		metadata: args.metadata,
		coalesceUntil: args.coalesceUntil,
		createdAt: now,
		updatedAt: now,
	});
}

async function markEventCanceled(
	ctx: MutationCtx,
	event: Doc<"notificationEvents">,
	reason: CanceledReason,
) {
	await ctx.db.patch(event._id, {
		status: "canceled",
		canceledReason: reason,
		updatedAt: Date.now(),
	});
}

async function insertDelivery(
	ctx: MutationCtx,
	args: {
		eventId: Id<"notificationEvents">;
		recipient?: Recipient;
		channel?: Doc<"notificationDeliveries">["channel"];
		status: "queued" | "sent" | "failed" | "skipped";
		attemptCount?: number;
		providerMessageId?: string;
		error?: string;
		sentAt?: number;
		pushDeviceId?: Id<"pushDevices">;
		recipientPushToken?: string;
	},
) {
	const now = Date.now();
	return await ctx.db.insert("notificationDeliveries", {
		notificationEventId: args.eventId,
		recipientUserId: args.recipient?.userId,
		recipientEmail: args.recipient?.email,
		pushDeviceId: args.pushDeviceId,
		recipientPushToken: args.recipientPushToken,
		channel: args.channel ?? "email",
		status: args.status,
		providerMessageId: args.providerMessageId,
		attemptCount: args.attemptCount ?? 0,
		error: args.error,
		sentAt: args.sentAt,
		createdAt: now,
		updatedAt: now,
	});
}

async function sendEvent(ctx: MutationCtx, eventId: Id<"notificationEvents">) {
	const event = await ctx.db.get(eventId);
	if (!event || event.status === "sent" || event.status === "canceled") {
		return;
	}
	const now = Date.now();
	if (event.type === "reviewAlert") {
		await markEventCanceled(ctx, event, "killSwitch");
		return;
	}
	if (
		event.status === "coalescing" &&
		event.coalesceUntil !== undefined &&
		event.coalesceUntil > now
	) {
		return;
	}
	if (!event.transactional && isNonTransactionalPaused()) {
		await markEventCanceled(ctx, event, "killSwitch");
		return;
	}

	const recipients = dedupeRecipients(
		await resolveRecipients(ctx, event),
	).filter((recipient) => recipient.email.trim().length > 0);
	if (recipients.length === 0) {
		await markEventCanceled(ctx, event, "noEligibleRecipients");
		return;
	}

	let sentCount = 0;
	let failureCount = 0;
	let skippedCount = 0;
	let firstSkipReason: CanceledReason | null = null;
	const householdName = await getHouseholdName(ctx, event.householdId);

	for (const recipient of recipients) {
		if (
			event.actorUserId !== undefined &&
			recipient.userId === event.actorUserId
		) {
			skippedCount += 1;
			firstSkipReason ??= "actorSuppressed";
			await insertDelivery(ctx, {
				eventId: event._id,
				recipient,
				channel: "email",
				status: "skipped",
				error: "actorSuppressed",
			});
			continue;
		}
		const emailAllowed = await emailAllowedByPrefs(ctx, event, recipient);
		const pushAllowed = await pushAllowedByPrefs(ctx, event, recipient);
		if (!emailAllowed && !pushAllowed) {
			skippedCount += 1;
			firstSkipReason ??= "emailDisabled";
			await insertDelivery(ctx, {
				eventId: event._id,
				recipient,
				channel: "email",
				status: "skipped",
				error: "emailDisabled",
			});
			continue;
		}

		if (emailAllowed) {
			const preferencesUrl = `${getAppUrl("/settings")}?tab=notifications`;
			const privacyUrl = env.PRIVACY_URL ?? MARKETING_PRIVACY_URL;
			const itemRows = await buildItemRows(ctx, event);
			const rendered = renderNotificationEmail({
				event: {
					...event,
					metadata: {
						...event.metadata,
						appUrl: event.metadata.appUrl ?? getAppUrl("/inbox"),
						householdName: event.metadata.householdName ?? householdName,
					},
				},
				recipientName: recipient.name,
				recipientEmail: recipient.email,
				appUrl: getAppUrl("/inbox"),
				preferencesUrl,
				privacyUrl,
				itemRows,
			});

			await insertDelivery(ctx, {
				eventId: event._id,
				recipient,
				channel: "email",
				status: "queued",
				attemptCount: 1,
			});
			try {
				const providerMessageId = await resend.sendEmail(ctx, {
					from: fromAddressFor(event.type),
					to: recipient.email,
					subject: rendered.subject,
					html: rendered.html,
					text: rendered.text,
					replyTo: getReplyTo(event.type),
				});
				sentCount += 1;
				await insertDelivery(ctx, {
					eventId: event._id,
					recipient,
					channel: "email",
					status: "sent",
					attemptCount: 1,
					providerMessageId: String(providerMessageId),
					sentAt: Date.now(),
				});
			} catch (error) {
				failureCount += 1;
				const message =
					error instanceof Error ? error.message : "notification_send_failed";
				await insertDelivery(ctx, {
					eventId: event._id,
					recipient,
					channel: "email",
					status: "failed",
					attemptCount: 1,
					error: message,
				});
			}
		}

		if (pushAllowed && recipient.userId) {
			const devices = await getEnabledPushDevices(ctx, recipient.userId);
			if (devices.length === 0) {
				skippedCount += 1;
				await insertDelivery(ctx, {
					eventId: event._id,
					recipient,
					channel: "push",
					status: "skipped",
					error: "noPushDevice",
				});
				continue;
			}
			const content = buildPushContent(event, householdName);
			for (const device of devices) {
				const deliveryId = await insertDelivery(ctx, {
					eventId: event._id,
					recipient,
					channel: "push",
					status: "queued",
					attemptCount: 1,
					pushDeviceId: device._id,
					recipientPushToken: device.token,
				});
				sentCount += 1;
				await ctx.scheduler.runAfter(
					0,
					internal.notifications.sendPushDelivery,
					{
						deliveryId,
						pushDeviceId: device._id,
						token: device.token,
						title: content.title,
						body: content.body,
						path: content.path,
						notificationEventId: event._id,
					},
				);
			}
		}
	}

	if (sentCount > 0) {
		await ctx.db.patch(event._id, {
			status: "sent",
			updatedAt: Date.now(),
		});
		return;
	}
	if (failureCount > 0) {
		await ctx.db.patch(event._id, {
			status: "failed",
			canceledReason: "sendFailed",
			lastError: "All delivery attempts failed",
			updatedAt: Date.now(),
		});
		return;
	}
	if (skippedCount > 0) {
		await markEventCanceled(
			ctx,
			event,
			firstSkipReason ?? "noEligibleRecipients",
		);
	}
}

export const enqueue = internalMutation({
	args: {
		type: notificationType,
		idempotencyKey: v.string(),
		householdId: v.optional(v.id("households")),
		userId: v.optional(v.id("users")),
		actorUserId: v.optional(v.id("users")),
		itemId: v.optional(v.id("items")),
		messageId: v.optional(v.id("messages")),
		candidateId: v.optional(v.id("extractionCandidates")),
		inviteId: v.optional(v.id("invites")),
		metadata: notificationMetadata,
		coalesceUntil: v.optional(v.number()),
	},
	returns: v.id("notificationEvents"),
	handler: async (ctx, args) => await enqueueNotification(ctx, args),
});

export const sendOnboardingRecoveryEmail = internalMutation({
	args: { householdId: v.id("households"), userId: v.id("users") },
	returns: v.null(),
	handler: async (ctx, args) => {
		if (!isOnboardingRecoveryEmailEnabled()) return null;
		const household = await ctx.db.get(args.householdId);
		if (!household || household.createdBy !== args.userId) return null;
		const source = await ctx.db
			.query("sources")
			.withIndex("by_householdId_and_kind", (q) =>
				q
					.eq("householdId", args.householdId)
					.eq("kind", FORWARDING_SOURCE_KIND),
			)
			.unique();
		if (!source?.forwardingAddress || source.lastReceivedAt !== undefined) {
			return null;
		}
		await enqueueNotification(ctx, {
			type: "onboardingRecovery",
			idempotencyKey: `onboardingRecovery:${args.householdId}`,
			householdId: args.householdId,
			userId: args.userId,
			metadata: {
				householdName: household.name,
				forwardingAddress: source.forwardingAddress,
			},
		});
		await ctx.runMutation(internal.notifications.flushEmailQueue, { limit: 5 });
		return null;
	},
});

export const flushEmailQueue = internalMutation({
	args: { limit: v.optional(v.number()) },
	returns: v.null(),
	handler: async (ctx, args) => {
		const limit = Math.min(args.limit ?? MAX_QUEUE_BATCH, MAX_QUEUE_BATCH);
		const now = Date.now();
		const coalescing = await ctx.db
			.query("notificationEvents")
			.withIndex("by_status", (q) => q.eq("status", "coalescing"))
			.take(limit);
		for (const event of coalescing) {
			if (event.coalesceUntil !== undefined && event.coalesceUntil <= now) {
				await ctx.db.patch(event._id, { status: "ready", updatedAt: now });
			}
		}
		const ready = await ctx.db
			.query("notificationEvents")
			.withIndex("by_status", (q) => q.eq("status", "ready"))
			.take(limit);
		const pending = await ctx.db
			.query("notificationEvents")
			.withIndex("by_status", (q) => q.eq("status", "pending"))
			.take(Math.max(0, limit - ready.length));
		for (const event of [...ready, ...pending]) {
			await sendEvent(ctx, event._id);
		}
		return null;
	},
});

export const recordDelivery = internalMutation({
	args: {
		notificationEventId: v.id("notificationEvents"),
		recipientEmail: v.string(),
		status: v.union(
			v.literal("sent"),
			v.literal("failed"),
			v.literal("skipped"),
		),
		providerMessageId: v.optional(v.string()),
		error: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		await insertDelivery(ctx, {
			eventId: args.notificationEventId,
			recipient: { email: args.recipientEmail },
			status: args.status,
			providerMessageId: args.providerMessageId,
			error: args.error,
			sentAt: args.status === "sent" ? Date.now() : undefined,
		});
		return null;
	},
});

export const recordPushDeliveryResult = internalMutation({
	args: {
		deliveryId: v.id("notificationDeliveries"),
		pushDeviceId: v.id("pushDevices"),
		status: v.union(v.literal("sent"), v.literal("failed")),
		providerMessageId: v.optional(v.string()),
		error: v.optional(v.string()),
		disableDevice: v.optional(v.boolean()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const now = Date.now();
		await ctx.db.patch(args.deliveryId, {
			status: args.status,
			providerMessageId: args.providerMessageId,
			error: args.error,
			sentAt: args.status === "sent" ? now : undefined,
			updatedAt: now,
		});
		if (args.disableDevice) {
			await ctx.db.patch(args.pushDeviceId, {
				enabled: false,
				disabledReason: args.error ?? "pushDeviceDisabled",
				updatedAt: now,
			});
		}
		return null;
	},
});

function isDeviceInvalidError(error: string | undefined) {
	return error === "DeviceNotRegistered" || error === "InvalidPushToken";
}

export const sendPushDelivery = internalAction({
	args: {
		deliveryId: v.id("notificationDeliveries"),
		pushDeviceId: v.id("pushDevices"),
		token: v.string(),
		title: v.string(),
		body: v.string(),
		path: v.string(),
		notificationEventId: v.id("notificationEvents"),
	},
	returns: v.null(),
	handler: async (ctx: ActionCtx, args) => {
		try {
			const response = await fetch("https://exp.host/--/api/v2/push/send", {
				method: "POST",
				headers: {
					Accept: "application/json",
					"Accept-encoding": "gzip, deflate",
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					to: args.token,
					sound: "default",
					title: args.title,
					body: args.body,
					data: {
						path: args.path,
						notificationEventId: args.notificationEventId,
					},
				}),
			});
			const payload = (await response.json().catch(() => null)) as {
				data?: {
					status?: string;
					id?: string;
					message?: string;
					details?: { error?: string };
				};
			} | null;
			const data = payload?.data;
			if (response.ok && data?.status === "ok") {
				await ctx.runMutation(internal.notifications.recordPushDeliveryResult, {
					deliveryId: args.deliveryId,
					pushDeviceId: args.pushDeviceId,
					status: "sent",
					providerMessageId: data.id,
				});
				return null;
			}
			const providerError =
				data?.details?.error ??
				data?.message ??
				`expo_push_failed_${response.status}`;
			await ctx.runMutation(internal.notifications.recordPushDeliveryResult, {
				deliveryId: args.deliveryId,
				pushDeviceId: args.pushDeviceId,
				status: "failed",
				error: providerError,
				disableDevice: isDeviceInvalidError(data?.details?.error),
			});
		} catch (error) {
			await ctx.runMutation(internal.notifications.recordPushDeliveryResult, {
				deliveryId: args.deliveryId,
				pushDeviceId: args.pushDeviceId,
				status: "failed",
				error: error instanceof Error ? error.message : "expo_push_failed",
			});
		}
		return null;
	},
});

export const registerPushDevice = mutation({
	args: {
		token: v.string(),
		platform: pushDevicePlatformValidator,
		deviceId: v.optional(v.string()),
		deviceName: v.optional(v.string()),
		appVersion: v.optional(v.string()),
		buildNumber: v.optional(v.string()),
		projectId: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const token = args.token.trim();
		if (!token) throw new ConvexError("Push token is required");
		const now = Date.now();
		const existing = await ctx.db
			.query("pushDevices")
			.withIndex("by_token", (q) => q.eq("token", token))
			.unique();
		const patch = {
			userId,
			token,
			platform: args.platform,
			deviceId: args.deviceId,
			deviceName: args.deviceName,
			appVersion: args.appVersion,
			buildNumber: args.buildNumber,
			projectId: args.projectId,
			enabled: true,
			disabledReason: undefined,
			lastRegisteredAt: now,
			updatedAt: now,
		};
		if (existing) {
			await ctx.db.patch(existing._id, patch);
			return null;
		}
		await ctx.db.insert("pushDevices", {
			...patch,
			createdAt: now,
		});
		return null;
	},
});

export const disablePushDevice = mutation({
	args: {
		token: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const now = Date.now();
		if (args.token !== undefined) {
			const token = args.token.trim();
			const device = await ctx.db
				.query("pushDevices")
				.withIndex("by_token", (q) => q.eq("token", token))
				.unique();
			if (device?.userId === userId) {
				await ctx.db.patch(device._id, {
					enabled: false,
					disabledReason: "userDisabled",
					updatedAt: now,
				});
			}
			return null;
		}
		const devices = await ctx.db
			.query("pushDevices")
			.withIndex("by_userId_and_enabled", (q) =>
				q.eq("userId", userId).eq("enabled", true),
			)
			.take(50);
		for (const device of devices) {
			await ctx.db.patch(device._id, {
				enabled: false,
				disabledReason: "userDisabled",
				updatedAt: now,
			});
		}
		return null;
	},
});

export const hasEnabledPushDevice = query({
	args: {},
	returns: v.boolean(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const devices = await getEnabledPushDevices(ctx, userId);
		return devices.length > 0;
	},
});

export const markPushPermissionPrompted = mutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const user = await ctx.db.get(userId);
		if (user && user.mobilePushPromptedAt === undefined) {
			await ctx.db.patch(userId, { mobilePushPromptedAt: Date.now() });
		}
		return null;
	},
});

export const sendTestPushNotification = mutation({
	args: {},
	returns: v.object({
		queued: v.number(),
	}),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const householdId = await getCurrentHouseholdForUser(ctx, userId);
		if (!householdId) throw new ConvexError("No household found");
		const prefs = (await getPrefs(ctx, householdId, userId)) ?? defaultPrefs();
		if (!prefs.pushEnabled) {
			throw new ConvexError("Push notifications are not enabled");
		}
		const devices = await getEnabledPushDevices(ctx, userId);
		if (devices.length === 0) {
			throw new ConvexError("No enabled push device found");
		}

		const eventId = await enqueueNotification(ctx, {
			type: "testPush",
			idempotencyKey: `testPush:${userId}:${Date.now()}`,
			householdId,
			userId,
			metadata: {},
		});
		await sendEvent(ctx, eventId);
		return { queued: devices.length };
	},
});

export const sendTestDueReminderNotification = mutation({
	args: {},
	returns: v.object({
		queued: v.number(),
	}),
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const householdId = await getCurrentHouseholdForUser(ctx, userId);
		if (!householdId) throw new ConvexError("No household found");
		const prefs = (await getPrefs(ctx, householdId, userId)) ?? defaultPrefs();
		if (!prefs.pushEnabled) {
			throw new ConvexError("Push notifications are not enabled");
		}
		// Due reminders are gated on this pref for both email and push, so a real
		// dueReminder event would be suppressed if it's off — fail loudly instead.
		if (!prefs.dueSoonEnabled) {
			throw new ConvexError("Due reminders are turned off");
		}
		const devices = await getEnabledPushDevices(ctx, userId);
		if (devices.length === 0) {
			throw new ConvexError("No enabled push device found");
		}

		// Pull the user's real due-soon/overdue items so the test mirrors a real
		// reminder; fall back to a sample title when there's nothing due.
		const now = Date.now();
		const activeMembers = await getActiveMembers(ctx, householdId);
		const candidates = [
			...(await ctx.db
				.query("items")
				.withIndex("by_householdId_and_status_and_dueAt", (q) =>
					q
						.eq("householdId", householdId)
						.eq("status", "new")
						.lte("dueAt", now + 2 * DAY_MS),
				)
				.take(100)),
			...(await ctx.db
				.query("items")
				.withIndex("by_householdId_and_status_and_dueAt", (q) =>
					q
						.eq("householdId", householdId)
						.eq("status", "active")
						.lte("dueAt", now + 2 * DAY_MS),
				)
				.take(100)),
		].filter(isOpenActionItem);
		const dueItems: Doc<"items">[] = [];
		for (const item of candidates) {
			if (item.dueAt === undefined) continue;
			const recipients = await getRecipientsForDueItem(item, activeMembers);
			if (recipients.includes(userId)) dueItems.push(item);
		}

		const household = await ctx.db.get(householdId);
		const eventId = await enqueueNotification(ctx, {
			type: "dueReminder",
			idempotencyKey: `dueReminder:test:${userId}:${now}`,
			householdId,
			userId,
			pushOnly: true,
			metadata: {
				householdName: household?.name,
				itemIds: dueItems.slice(0, MAX_METADATA_ITEMS).map((item) => item._id),
				itemTitles:
					dueItems.length > 0
						? dueItems.slice(0, MAX_METADATA_ITEMS).map((item) => item.title)
						: ["Sample reminder — nothing is currently due"],
				dueReminderKind: "summary",
				appUrl: getAppUrl("/inbox"),
			},
		});
		await sendEvent(ctx, eventId);
		return { queued: devices.length };
	},
});

async function getCurrentHouseholdForUser(
	ctx: QueryCtx | MutationCtx,
	userId: Id<"users">,
) {
	const [membership] = await ctx.db
		.query("householdMembers")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.take(1);
	return membership?.householdId;
}

export const getCurrentPreferences = query({
	args: {},
	handler: async (ctx) => {
		const { userId } = await requireUser(ctx);
		const householdId = await getCurrentHouseholdForUser(ctx, userId);
		if (!householdId) return null;
		const prefs = await getPrefs(ctx, householdId, userId);
		if (prefs) return normalizePrefs(prefs);
		return {
			householdId,
			...defaultPrefs(),
			pushEnabled: false,
		};
	},
});

export const updateCurrentPreferences = mutation({
	args: {
		emailEnabled: v.optional(v.boolean()),
		pushEnabled: v.optional(v.boolean()),
		digestEnabled: v.optional(v.boolean()),
		dueSoonEnabled: v.optional(v.boolean()),
		ingestionReceiptEnabled: v.optional(v.boolean()),
		assignmentAlertEnabled: v.optional(v.boolean()),
		reminderHour: v.optional(v.number()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		const { userId } = await requireUser(ctx);
		const householdId = await getCurrentHouseholdForUser(ctx, userId);
		if (!householdId) throw new ConvexError("No household found");
		if (
			args.reminderHour !== undefined &&
			(!Number.isInteger(args.reminderHour) ||
				args.reminderHour < 0 ||
				args.reminderHour > 23)
		) {
			throw new ConvexError("reminderHour must be an integer between 0 and 23");
		}
		const existing = await getPrefs(ctx, householdId, userId);
		const now = Date.now();
		const patch = {
			emailEnabled: args.emailEnabled ?? existing?.emailEnabled ?? true,
			pushEnabled: args.pushEnabled ?? existing?.pushEnabled ?? false,
			digestEnabled: args.digestEnabled ?? existing?.digestEnabled ?? true,
			dueSoonEnabled: args.dueSoonEnabled ?? existing?.dueSoonEnabled ?? true,
			ingestionReceiptEnabled:
				args.ingestionReceiptEnabled ??
				existing?.ingestionReceiptEnabled ??
				true,
			assignmentAlertEnabled:
				args.assignmentAlertEnabled ??
				existing?.assignmentAlertEnabled ??
				false,
			reminderHour: args.reminderHour ?? existing?.reminderHour,
			updatedAt: now,
		};
		if (existing) {
			await ctx.db.patch(existing._id, patch);
			return null;
		}
		await ctx.db.insert("notificationPrefs", {
			householdId,
			userId,
			...patch,
			createdAt: now,
		});
		return null;
	},
});

function getLocalDateKey(timestamp: number, timezone: string) {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(new Date(timestamp));
	const values = Object.fromEntries(
		parts.map((part) => [part.type, part.value]),
	);
	return `${values.year}-${values.month}-${values.day}`;
}

function getLocalHour(timestamp: number, timezone: string) {
	return Number(
		new Intl.DateTimeFormat("en-US", {
			timeZone: timezone,
			hour: "numeric",
			hour12: false,
		}).format(new Date(timestamp)),
	);
}

function getLocalWeekday(timestamp: number, timezone: string) {
	return new Intl.DateTimeFormat("en-US", {
		timeZone: timezone,
		weekday: "short",
	}).format(new Date(timestamp));
}

function getIsoWeekKey(dateKey: string) {
	const date = new Date(`${dateKey}T00:00:00.000Z`);
	const day = date.getUTCDay() || 7;
	date.setUTCDate(date.getUTCDate() + 4 - day);
	const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
	const week = Math.ceil(
		((date.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7,
	);
	return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function isOpenActionItem(item: Doc<"items">) {
	return (
		(item.status === "new" || item.status === "active") &&
		normalizeActionability(item.actionability) === "action"
	);
}

async function getRecipientsForDueItem(
	item: Doc<"items">,
	activeMembers: Doc<"householdMembers">[],
) {
	if (item.ownerUserId) return [item.ownerUserId];
	const owners = activeMembers
		.filter((member) => member.role === "owner")
		.map((member) => member.userId);
	return owners.length > 0
		? owners
		: activeMembers.map((member) => member.userId);
}

export const enqueueDueReminderDigests = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const now = Date.now();
		const households = await ctx.db.query("households").take(100);
		for (const household of households) {
			const timezone = household.timezone || "UTC";
			const currentHour = getLocalHour(now, timezone);
			const activeMembers = await getActiveMembers(ctx, household._id);
			const dueNowUserIds = new Set<Id<"users">>();
			for (const member of activeMembers) {
				const prefs = await getPrefs(ctx, household._id, member.userId);
				if (reminderHourOf(prefs) === currentHour) {
					dueNowUserIds.add(member.userId);
				}
			}
			if (dueNowUserIds.size === 0) continue;
			const todayKey = getLocalDateKey(now, timezone);
			const tomorrowKey = getLocalDateKey(now + DAY_MS, timezone);
			const items = [
				...(await ctx.db
					.query("items")
					.withIndex("by_householdId_and_status_and_dueAt", (q) =>
						q
							.eq("householdId", household._id)
							.eq("status", "new")
							.lte("dueAt", now + 2 * DAY_MS),
					)
					.take(100)),
				...(await ctx.db
					.query("items")
					.withIndex("by_householdId_and_status_and_dueAt", (q) =>
						q
							.eq("householdId", household._id)
							.eq("status", "active")
							.lte("dueAt", now + 2 * DAY_MS),
					)
					.take(100)),
			].filter(isOpenActionItem);
			const byUser = new Map<
				Id<"users">,
				{ itemIds: Id<"items">[]; titles: string[] }
			>();
			for (const item of items) {
				if (item.dueAt === undefined) continue;
				const dueKey = getLocalDateKey(item.dueAt, timezone);
				if (dueKey > tomorrowKey) continue;
				if (
					dueKey !== todayKey &&
					dueKey !== tomorrowKey &&
					dueKey >= todayKey
				) {
					continue;
				}
				const recipients = await getRecipientsForDueItem(item, activeMembers);
				for (const userId of recipients) {
					const group = byUser.get(userId) ?? { itemIds: [], titles: [] };
					group.itemIds.push(item._id);
					group.titles.push(item.title);
					byUser.set(userId, group);
				}
			}
			for (const [userId, group] of byUser) {
				if (!dueNowUserIds.has(userId)) continue;
				await enqueueNotification(ctx, {
					type: "dueReminder",
					idempotencyKey: `dueReminder:${household._id}:${userId}:${todayKey}:summary`,
					householdId: household._id,
					userId,
					metadata: {
						householdName: household.name,
						itemIds: group.itemIds.slice(0, MAX_METADATA_ITEMS),
						itemTitles: group.titles.slice(0, MAX_METADATA_ITEMS),
						dueReminderKind: "summary",
						appUrl: getAppUrl("/inbox"),
					},
				});
			}
		}
		return null;
	},
});

export const enqueueWeeklyDigests = internalMutation({
	args: {},
	returns: v.null(),
	handler: async (ctx) => {
		const now = Date.now();
		const households = await ctx.db.query("households").take(100);
		for (const household of households) {
			const timezone = household.timezone || "UTC";
			if (getLocalWeekday(now, timezone) !== "Mon") continue;
			const currentHour = getLocalHour(now, timezone);
			const activeMembers = await getActiveMembers(ctx, household._id);
			const dueNowUserIds = new Set<Id<"users">>();
			for (const member of activeMembers) {
				const prefs = await getPrefs(ctx, household._id, member.userId);
				if (reminderHourOf(prefs) === currentHour) {
					dueNowUserIds.add(member.userId);
				}
			}
			if (dueNowUserIds.size === 0) continue;
			const dateKey = getLocalDateKey(now, timezone);
			const weekKey = getIsoWeekKey(dateKey);
			const items = await ctx.db
				.query("items")
				.withIndex("by_householdId_and_visiblePrimaryDateAt", (q) =>
					q.eq("householdId", household._id).gte("visiblePrimaryDateAt", 0),
				)
				.take(100);
			const visibleItems = items
				.filter((item) => item.status !== "dismissed")
				.slice(0, 8);
			const titles = visibleItems.map((item) => item.title);
			const digestItemIds = visibleItems.map((item) => item._id);
			for (const member of activeMembers) {
				if (!dueNowUserIds.has(member.userId)) continue;
				await enqueueNotification(ctx, {
					type: "weeklyDigest",
					idempotencyKey: `weeklyDigest:${household._id}:${member.userId}:${weekKey}`,
					householdId: household._id,
					userId: member.userId,
					metadata: {
						householdName: household.name,
						itemIds: digestItemIds,
						itemTitles: titles,
						appUrl: getAppUrl("/inbox"),
					},
				});
			}
		}
		return null;
	},
});
