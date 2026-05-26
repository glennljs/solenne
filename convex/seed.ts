import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { ensureForwardingSourceForHousehold } from "./forwarding";
import { getPrimaryDateAt } from "./lib/itemDates";
import { getVisiblePrimaryDateAt } from "./lib/itemVisibility";

// Internal-only seeding for App Store screenshots. Run from the CLI against a
// DEV deployment, never prod:
//   npx convex run seed:seedScreenshotDemo '{"email":"you@example.com"}'
//
// It fills the signed-in demo user's household with realistic, well-dated
// content so every inbox section (Overdue / Needs action / Upcoming / Later /
// Done), the Review queue, and the Emails screen render fully. Rows are inserted
// directly (the real AI pipeline is intentionally bypassed) so titles, dates,
// senders, and confidence scores are deterministic and free.

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

// Every wall-clock time (event start/end, due dates, email receipts) is anchored
// to this timezone, and the household record stores it too (it shows as the
// Calendar header label). The app formats times in the *device* timezone, so this
// is set to the screenshot simulator's zone — which inherits the host Mac — so the
// displayed hours match the realistic times set below without touching the device.
const HOUSEHOLD_TIMEZONE = "Asia/Singapore";

// Anything created by a seed run is tagged with this email domain so reset can
// clean up the seeded partner user without touching the real auth-owned user.
const SEED_USER_DOMAIN = "@solenne.seed";
const PARTNER_EMAIL = `jordan${SEED_USER_DOMAIN}`;
const PARTNER_NAME = "Jordan";

// Clean, brandable forwarding address for screenshots, on the main domain
// rather than the inbound subdomain + random suffix the production helper
// generates.
const SCREENSHOT_FORWARDING_DOMAIN = "solenne.life";

type ItemSpec = {
	title: string;
	type: Doc<"items">["type"];
	actionability: "action" | "fyi";
	status: Doc<"items">["status"];
	owner?: "you" | "partner";
	summary?: string;
	location?: string;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	completedAt?: number;
	confidenceScore?: number;
};

type EmailSpec = {
	subject: string;
	fromName: string;
	fromAddress: string;
	snippet: string;
	normalizedText: string;
	receivedAt: number;
	attachmentFilename?: string;
	// Pending review-queue candidates extracted from this email. A single email can
	// yield several (e.g. a newsletter with multiple reminders) — they share one
	// extraction run, matching how the real pipeline records a multi-item message.
	candidates?: Array<{
		title: string;
		itemType: Doc<"items">["type"];
		actionability: "action" | "fyi";
		summary?: string;
		dueAt?: number;
		startAt?: number;
		allDay?: boolean;
		confidenceScore: number;
		fromAttachment?: boolean;
		// Sentence this candidate was extracted from; falls back to the email snippet.
		evidenceText?: string;
	}>;
};

export const seedScreenshotDemo = internalMutation({
	args: {
		email: v.string(),
		// Defaults to true: wipe and rebuild the demo household so re-runs don't
		// pile up duplicates.
		reset: v.optional(v.boolean()),
		// Set true if you also want to screenshot the activation checklist / tips;
		// defaults to dismissing them for a clean inbox shot.
		showOnboardingBanners: v.optional(v.boolean()),
		// Override the forwarding address shown on the inbox/settings screens.
		// Defaults to a clean address derived from the household name.
		forwardingAddress: v.optional(v.string()),
	},
	returns: v.object({
		householdId: v.id("households"),
		forwardingAddress: v.string(),
		itemCount: v.number(),
		candidateCount: v.number(),
		messageCount: v.number(),
	}),
	handler: async (ctx, args) => {
		const now = Date.now();
		const reset = args.reset ?? true;

		const demoUser = await ctx.db
			.query("users")
			.withIndex("email", (q) => q.eq("email", args.email))
			.first();
		if (!demoUser) {
			throw new ConvexError(
				`No user with email ${args.email}. Sign up in the app with this email first, then re-run the seed.`,
			);
		}

		if (reset) {
			await clearDemoData(ctx, demoUser._id);
		}

		// --- Household + members --------------------------------------------------
		const householdName = "The Bennett Family";
		const householdId = await ctx.db.insert("households", {
			name: householdName,
			createdBy: demoUser._id,
			timezone: HOUSEHOLD_TIMEZONE,
			dateFormatPreference: "month_day",
			createdAt: now,
			updatedAt: now,
		});

		await ctx.db.insert("householdMembers", {
			householdId,
			userId: demoUser._id,
			userName: demoUser.name,
			userEmail: demoUser.email,
			role: "owner",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});

		const partnerId = await ctx.db.insert("users", {
			name: PARTNER_NAME,
			email: PARTNER_EMAIL,
			isAnonymous: false,
			createdAt: now,
			updatedAt: now,
		});
		await ctx.db.insert("householdMembers", {
			householdId,
			userId: partnerId,
			userName: PARTNER_NAME,
			userEmail: PARTNER_EMAIL,
			role: "member",
			status: "active",
			createdAt: now,
			joinedAt: now,
		});

		// --- Forwarding source ----------------------------------------------------
		// Reuse the production helper to create the source, then pin a clean,
		// brandable address so screenshots show the same address every run.
		const { sourceId } = await ensureForwardingSourceForHousehold(ctx, {
			householdId,
			householdName,
		});
		const localPart = householdName
			.toLowerCase()
			.replace(/^the\s+/, "")
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "");
		const forwardingAddress =
			args.forwardingAddress ?? `${localPart}@${SCREENSHOT_FORWARDING_DOMAIN}`;
		await ctx.db.patch(sourceId, {
			forwardingAddress,
			connectionEmail: forwardingAddress,
			updatedAt: now,
		});

		const ownerId = (owner?: "you" | "partner") =>
			owner === "you"
				? demoUser._id
				: owner === "partner"
					? partnerId
					: undefined;

		// --- Emails, extraction runs, and review-queue candidates -----------------
		const emails: EmailSpec[] = [
			{
				subject:
					"4th grade Botanical Garden field trip — permission slip attached",
				fromName: "Ms. Rivera",
				fromAddress: "grade4@lincolnelementary.org",
				snippet:
					"Please sign and return the attached permission slip by Friday so Maya can join the trip.",
				normalizedText:
					"Dear parents,\n\nPlease find attached the permission slip for the 4th grade science trip to the Botanical Garden. Kindly sign and return it by Friday.\n\nThank you,\nMs. Rivera",
				receivedAt: now - 3 * HOUR_MS,
				attachmentFilename: "permission-slip.pdf",
				candidates: [
					{
						title: "Sign field trip permission slip",
						itemType: "form",
						actionability: "action",
						summary: "Due Friday for the 4th grade Botanical Garden trip.",
						dueAt: at(now, 4, 17, 0),
						confidenceScore: 0.94,
						fromAttachment: true,
					},
				],
			},
			{
				subject: "Your school photo order is ready — $24 due",
				fromName: "Lifetouch Photos",
				fromAddress: "orders@lifetouch.com",
				snippet:
					"Order Maya's Spring portraits before the deadline. Package A is $24.",
				normalizedText:
					"Hi there,\n\nMaya's Spring portraits are ready to order. Package A is $24 and the ordering window closes in one week.\n\nThanks,\nLifetouch",
				receivedAt: at(now, -1, 9, 12),
				candidates: [
					{
						title: "Order school photos — $24",
						itemType: "payment",
						actionability: "action",
						summary: "Package A, ordering window closes in a week.",
						dueAt: at(now, 7, 23, 0),
						confidenceScore: 0.88,
					},
				],
			},
			{
				subject: "Oakwood PTA meeting this Thursday at 7pm",
				fromName: "Oakwood PTA",
				fromAddress: "pta@oakwood.org",
				snippet:
					"Join us in the school hall to plan the spring fundraiser. All parents welcome.",
				normalizedText:
					"Hello families,\n\nOur next PTA meeting is this Thursday at 7:00pm in the school hall. We'll be planning the spring fundraiser — all parents welcome.\n\nWarmly,\nOakwood PTA",
				receivedAt: at(now, -2, 18, 45),
				candidates: [
					{
						title: "PTA meeting",
						itemType: "event",
						actionability: "fyi",
						summary: "School hall, planning the spring fundraiser.",
						startAt: at(now, 5, 19, 0),
						confidenceScore: 0.72,
					},
				],
			},
			// One newsletter that bundles several reminders — the hero example of the
			// AI splitting a single email into multiple review-queue candidates.
			{
				subject: "Fall newsletter — a lot going on!",
				fromName: "Lincoln Elementary",
				fromAddress: "news@lincolnelementary.org",
				snippet:
					"A few reminders before the long weekend: Picture Day Oct 14, permission slip due Friday, and a $12 science-museum trip.",
				normalizedText:
					"Hi families — a few reminders before the long weekend. Picture Day is Oct 14, please send back the permission slip by Fri, and the science-museum trip is $12 per student, payable at the front office.\n\n— Lincoln Elementary",
				receivedAt: now - 2 * HOUR_MS,
				attachmentFilename: "newsletter.pdf",
				candidates: [
					{
						title: "Send back permission slip",
						itemType: "form",
						actionability: "action",
						summary: "Due Friday, per the fall newsletter.",
						dueAt: nextWeekdayAt(now, 5, 17, 0),
						confidenceScore: 0.9,
						fromAttachment: true,
						evidenceText: "please send back the permission slip by Fri",
					},
					{
						title: "Pay science-museum trip — $12",
						itemType: "payment",
						actionability: "action",
						summary: "$12 per student, payable at the front office.",
						confidenceScore: 0.85,
						evidenceText: "the science-museum trip is $12 per student",
					},
					{
						title: "Picture Day",
						itemType: "event",
						actionability: "fyi",
						summary: "School photos — Oct 14.",
						startAt: nextAnnualDateAt(now, 10, 14, 9, 0),
						allDay: true,
						confidenceScore: 0.79,
						evidenceText: "Picture Day is Oct 14",
					},
				],
			},
			{
				subject: "Swim lesson confirmed — Saturday 10:00am",
				fromName: "Riptide Swim School",
				fromAddress: "bookings@riptideswim.com",
				snippet: "Maya's Level 3 lesson is confirmed for Saturday at 10:00am.",
				normalizedText:
					"Hi,\n\nThis confirms Maya's Level 3 swim lesson on Saturday at 10:00am with Coach Lena. See you at the pool!\n\nRiptide Swim School",
				receivedAt: at(now, -5, 8, 5),
			},
		];

		let candidateCount = 0;
		for (let i = 0; i < emails.length; i += 1) {
			const email = emails[i];
			const hasAttachment = email.attachmentFilename !== undefined;
			const messageId = await ctx.db.insert("messages", {
				householdId,
				sourceId,
				status: "processed",
				subject: email.subject,
				fromName: email.fromName,
				fromAddress: email.fromAddress,
				toAddresses: [forwardingAddress],
				snippet: email.snippet,
				normalizedText: email.normalizedText,
				contentTruncated: false,
				attachmentDescriptors: hasAttachment
					? [
							{
								providerAttachmentId: `seed-att-${i}`,
								filename: email.attachmentFilename,
								contentType: "application/pdf",
							},
						]
					: undefined,
				hasAttachments: hasAttachment,
				attachmentCount: hasAttachment ? 1 : 0,
				sentAt: email.receivedAt,
				receivedAt: email.receivedAt,
				processedAt: email.receivedAt,
			});

			const candidates = email.candidates ?? [];
			if (candidates.length === 0) continue;

			// One extraction run per message produces all of its candidates, matching
			// how the real pipeline records a multi-item email.
			const runId = await ctx.db.insert("messageExtractionRuns", {
				messageId,
				householdId,
				sourceId,
				provider: "openai",
				model: "gpt-4o-mini",
				promptVersion: "seed-v1",
				inputHash: `seed-hash-${i}`,
				status: "completed",
				candidateCount: candidates.length,
				startedAt: email.receivedAt,
				finishedAt: email.receivedAt,
			});

			for (let j = 0; j < candidates.length; j += 1) {
				const c = candidates[j];
				await ctx.db.insert("extractionCandidates", {
					householdId,
					sourceId,
					messageId,
					runId,
					status: "pendingReview",
					actionability: c.actionability,
					itemType: c.itemType,
					title: c.title,
					summary: c.summary,
					dueAt: c.dueAt,
					startAt: c.startAt,
					allDay: c.allDay,
					confidenceScore: c.confidenceScore,
					requiresReview: c.confidenceScore < 0.8,
					evidenceText: c.evidenceText ?? email.snippet,
					evidenceSource: c.fromAttachment ? "attachment" : "body",
					attachmentFilename: c.fromAttachment
						? email.attachmentFilename
						: undefined,
					sourceFingerprint: `seed-fp-${i}-${j}`,
					createdAt: email.receivedAt,
					updatedAt: email.receivedAt,
				});
				candidateCount += 1;
			}
		}

		// --- Items across every inbox section -------------------------------------
		// Section is decided by actionability + dates (see
		// packages/items groupItemsIntoInboxSections); `type` drives the row dot.
		const items: ItemSpec[] = [
			// Overdue (action, dueAt < now)
			{
				title: "Pay 4th grade field-trip fee",
				type: "payment",
				actionability: "action",
				status: "active",
				owner: "you",
				summary: "$18 bus fee for the Botanical Garden trip.",
				dueAt: at(now, -2, 17, 0),
				confidenceScore: 0.93,
			},
			{
				title: "Return signed permission slip",
				type: "form",
				actionability: "action",
				status: "new",
				owner: "partner",
				dueAt: at(now, -1, 17, 0),
				confidenceScore: 0.95,
			},
			// Needs action (action, dueAt within ~7 days, or undated)
			{
				title: "RSVP for class party",
				type: "task",
				actionability: "action",
				status: "new",
				owner: "you",
				summary: "Let Ms. Rivera know if Maya can bring cupcakes.",
				dueAt: at(now, 1, 17, 0),
			},
			{
				title: "Submit reading log",
				type: "deadline",
				actionability: "action",
				status: "new",
				owner: "partner",
				dueAt: at(now, 3, 17, 0),
				confidenceScore: 0.84,
			},
			{
				title: "Order school photos",
				type: "payment",
				actionability: "action",
				status: "new",
				owner: "you",
				summary: "Package A — $24, closes this week.",
				dueAt: at(now, 5, 23, 0),
				confidenceScore: 0.88,
			},
			{
				title: "Refill EpiPen for school",
				type: "task",
				actionability: "action",
				status: "new",
				owner: "you",
			},
			// Upcoming events (fyi, startAt within 7 days)
			{
				title: "Parent–teacher conference",
				type: "event",
				actionability: "fyi",
				status: "new",
				location: "Room 12, Lincoln Elementary",
				startAt: at(now, 2, 16, 0),
				endAt: at(now, 2, 16, 30),
			},
			{
				title: "Soccer match vs Eastside",
				type: "event",
				actionability: "fyi",
				status: "new",
				location: "Riverside Park Field 3",
				startAt: at(now, 4, 9, 30),
				endAt: at(now, 4, 11, 0),
			},
			{
				title: "Early dismissal (half day)",
				type: "pickup",
				actionability: "fyi",
				status: "new",
				summary: "Pickup at 12:30pm — staff development afternoon.",
				startAt: at(now, 6, 12, 30),
			},
			// Later events (fyi, startAt > 7 days; spans months)
			{
				title: "Spring concert",
				type: "event",
				actionability: "fyi",
				status: "new",
				location: "School auditorium",
				startAt: at(now, 20, 19, 0),
			},
			{
				title: "School photo day",
				type: "event",
				actionability: "fyi",
				status: "new",
				startAt: at(now, 35, 9, 0),
				allDay: true,
			},
			{
				title: "Field day",
				type: "event",
				actionability: "fyi",
				status: "new",
				startAt: at(now, 55, 9, 0),
				allDay: true,
			},
			// Done (status done, completedAt within 14 days)
			{
				title: "Returned library books",
				type: "task",
				actionability: "action",
				status: "done",
				owner: "you",
				completedAt: now - 2 * DAY_MS,
			},
			{
				title: "Paid lunch account top-up",
				type: "payment",
				actionability: "action",
				status: "done",
				owner: "partner",
				completedAt: now - 6 * DAY_MS,
			},
		];

		for (const spec of items) {
			const primaryDateAt = getPrimaryDateAt({
				startAt: spec.startAt,
				dueAt: spec.dueAt,
			});
			await ctx.db.insert("items", {
				householdId,
				sourceId,
				ownerUserId: ownerId(spec.owner),
				status: spec.status,
				actionability: spec.actionability,
				type: spec.type,
				origin: "ai",
				changeState: "none",
				needsReview: false,
				title: spec.title,
				summary: spec.summary,
				location: spec.location,
				primaryDateAt,
				visiblePrimaryDateAt: getVisiblePrimaryDateAt({
					status: spec.status,
					primaryDateAt,
					startAt: spec.startAt,
					dueAt: spec.dueAt,
				}),
				dueAt: spec.dueAt,
				startAt: spec.startAt,
				endAt: spec.endAt,
				allDay: spec.allDay,
				confidenceScore: spec.confidenceScore,
				completedAt: spec.completedAt,
				createdAt: now,
				updatedAt: now,
			});
		}

		// --- Mark onboarding complete so the app routes straight to /inbox --------
		const banners = args.showOnboardingBanners
			? {}
			: {
					activationChecklistDismissedAt: now,
					firstCandidateBannerSeenAt: now,
					mobileTipApproveSeenAt: now,
					mobileTipCalendarSeenAt: now,
				};
		await ctx.db.patch(demoUser._id, {
			defaultHouseholdId: householdId,
			mobileIntroSeenAt: now,
			forwardingFilterOnboardingStatus: "confirmed",
			forwardingFilterOnboardingCompletedAt: now,
			onboardingCompletedAt: now,
			mobilePushPromptedAt: now,
			lastSeenAt: now,
			updatedAt: now,
			...banners,
		});

		return {
			householdId,
			forwardingAddress,
			itemCount: items.length,
			candidateCount,
			messageCount: emails.length,
		};
	},
});

// Builds a UTC timestamp for a wall-clock time in HOUSEHOLD_TIMEZONE: the calendar
// day `daysFromNow` from today (as observed in that zone) at the given local
// hour:minute. Anchoring to the household's zone rather than the seed machine's
// keeps every event/due time realistic for a US family wherever the seed is run.
function at(
	now: number,
	daysFromNow: number,
	hour: number,
	minute: number,
): number {
	const today = ymdInTimeZone(HOUSEHOLD_TIMEZONE, now);
	// Shift whole days via UTC arithmetic so month/year rollovers are handled and
	// DST transitions can't drop or duplicate a calendar day.
	const target = new Date(
		Date.UTC(today.year, today.month - 1, today.day + daysFromNow),
	);
	return zonedTime(
		HOUSEHOLD_TIMEZONE,
		target.getUTCFullYear(),
		target.getUTCMonth() + 1,
		target.getUTCDate(),
		hour,
		minute,
	);
}

// Next occurrence of a weekday (0=Sun … 6=Sat) at a wall-clock time in the
// household timezone, always in the future (today is skipped to a week out so the
// deadline never lands in the past). Used for "due Friday" style reminders.
function nextWeekdayAt(
	now: number,
	weekday: number,
	hour: number,
	minute: number,
): number {
	const today = ymdInTimeZone(HOUSEHOLD_TIMEZONE, now);
	const todayWeekday = new Date(
		Date.UTC(today.year, today.month - 1, today.day),
	).getUTCDay();
	const daysUntil = (weekday - todayWeekday + 7) % 7 || 7;
	return at(now, daysUntil, hour, minute);
}

// Next occurrence of a fixed calendar date (e.g. Oct 14) at a wall-clock time in
// the household timezone, rolling to next year if it has already passed. Keeps a
// dated reminder like "Picture Day is Oct 14" both future and faithful to the copy.
function nextAnnualDateAt(
	now: number,
	month: number,
	day: number,
	hour: number,
	minute: number,
): number {
	const { year } = ymdInTimeZone(HOUSEHOLD_TIMEZONE, now);
	const thisYear = zonedTime(
		HOUSEHOLD_TIMEZONE,
		year,
		month,
		day,
		hour,
		minute,
	);
	return thisYear > now
		? thisYear
		: zonedTime(HOUSEHOLD_TIMEZONE, year + 1, month, day, hour, minute);
}

// Numeric year/month/day for an instant as observed in `timeZone`.
function ymdInTimeZone(timeZone: string, utcMs: number) {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(new Date(utcMs));
	const get = (type: string) =>
		Number(parts.find((p) => p.type === type)?.value);
	return { year: get("year"), month: get("month"), day: get("day") };
}

// Converts a wall-clock time in `timeZone` to a UTC timestamp, accounting for the
// zone's UTC offset (including DST) at that instant.
function zonedTime(
	timeZone: string,
	year: number,
	month: number,
	day: number,
	hour: number,
	minute: number,
): number {
	const utcGuess = Date.UTC(year, month - 1, day, hour, minute);
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone,
		hourCycle: "h23",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
	}).formatToParts(new Date(utcGuess));
	const get = (type: string) =>
		Number(parts.find((p) => p.type === type)?.value);
	const wallAsUtc = Date.UTC(
		get("year"),
		get("month") - 1,
		get("day"),
		get("hour"),
		get("minute"),
		get("second"),
	);
	// offset = (zone wall clock) − UTC at this instant; subtract it to recover UTC.
	return utcGuess - (wallAsUtc - utcGuess);
}

// Deletes everything a prior seed created for this user's household so re-runs
// stay idempotent. Order matters: children before parents.
async function clearDemoData(ctx: MutationCtx, userId: Id<"users">) {
	const households = await ctx.db
		.query("households")
		.withIndex("by_createdBy", (q) => q.eq("createdBy", userId))
		.collect();

	for (const household of households) {
		const messages = await ctx.db
			.query("messages")
			.withIndex("by_householdId", (q) => q.eq("householdId", household._id))
			.collect();
		for (const message of messages) {
			for (const candidate of await ctx.db
				.query("extractionCandidates")
				.withIndex("by_messageId", (q) => q.eq("messageId", message._id))
				.collect()) {
				await ctx.db.delete(candidate._id);
			}
			for (const run of await ctx.db
				.query("messageExtractionRuns")
				.withIndex("by_messageId", (q) => q.eq("messageId", message._id))
				.collect()) {
				await ctx.db.delete(run._id);
			}
			await ctx.db.delete(message._id);
		}

		for (const event of await ctx.db
			.query("itemEvents")
			.withIndex("by_householdId", (q) => q.eq("householdId", household._id))
			.collect()) {
			await ctx.db.delete(event._id);
		}
		for (const item of await ctx.db
			.query("items")
			.withIndex("by_householdId", (q) => q.eq("householdId", household._id))
			.collect()) {
			await ctx.db.delete(item._id);
		}
		for (const source of await ctx.db
			.query("sources")
			.withIndex("by_householdId", (q) => q.eq("householdId", household._id))
			.collect()) {
			await ctx.db.delete(source._id);
		}
		for (const member of await ctx.db
			.query("householdMembers")
			.withIndex("by_householdId", (q) => q.eq("householdId", household._id))
			.collect()) {
			// Remove seeded partner users; never touch the real auth-owned user.
			if (member.userId !== userId) {
				const memberUser = await ctx.db.get(member.userId);
				if (memberUser?.email?.endsWith(SEED_USER_DOMAIN)) {
					await ctx.db.delete(memberUser._id);
				}
			}
			await ctx.db.delete(member._id);
		}
		await ctx.db.delete(household._id);
	}
}
