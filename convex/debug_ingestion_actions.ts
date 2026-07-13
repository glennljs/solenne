import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction, internalMutation } from "./_generated/server";

function getHardcodedTestEmail(now: number) {
	return {
		subject:
			"Year 4 science field trip to Botanic Gardens on Tuesday, April 16",
		fromName: "Ms. Tan",
		fromAddress: "year4@greenfield-primary.edu.sg",
		replyToAddress: "year4@greenfield-primary.edu.sg",
		toAddresses: ["family@solenne.test"],
		ccAddresses: ["office@greenfield-primary.edu.sg"],
		snippet:
			"Field trip on April 16, permission slip due April 12, fee due April 10, bring a hat and water bottle, pickup at 4:30 PM.",
		normalizedText: [
			"Dear parents,",
			"",
			"This is a reminder that the Year 4 science field trip to Botanic Gardens will take place on Tuesday, April 16.",
			"Students will depart school at 9:00 AM and return for pickup at the main gate at 4:30 PM.",
			"",
			"Please return the signed permission slip by Friday, April 12.",
			"The transport fee of $18 is due by Wednesday, April 10.",
			"",
			"Students should bring a sun hat, a water bottle, and a small notebook.",
			"They should wear their PE uniform.",
			"",
			"Thank you,",
			"Ms. Tan",
		].join("\n"),
		normalizedHtml: undefined,
		contentTruncated: false,
		hasAttachments: false,
		attachmentCount: 0,
		attachmentDescriptors: [] as Array<{
			providerAttachmentId: string;
			filename?: string;
			contentType?: string;
			contentDisposition?: string;
			contentId?: string;
		}>,
		sentAt: now,
		receivedAt: now,
	};
}

export const debugIngestHardcodedTestEmail: ReturnType<typeof internalAction> =
	internalAction({
		args: { sourceId: v.id("sources") },
		returns: v.object({
			messageId: v.id("messages"),
			sourceId: v.id("sources"),
			sourceKind: v.string(),
			externalMessageId: v.string(),
		}),
		handler: async (ctx, args) => {
			const source = await ctx.runQuery(internal.forwarding.getSourceById, {
				sourceId: args.sourceId,
			});
			if (!source) {
				throw new Error("Source not found");
			}
			if (source.kind !== "forwardingEmail") {
				throw new Error("Debug ingestion only supports forwarding inboxes");
			}

			const now = Date.now();
			const externalMessageId = `debug-test-${now}`;
			const externalThreadId = `debug-thread-${now}`;
			const email = getHardcodedTestEmail(now);

			const messageId: Id<"messages"> = await ctx.runMutation(
				internal.forwarding.upsertForwardedMessage,
				{
					householdId: source.householdId,
					sourceId: source._id,
					subject: email.subject,
					fromName: email.fromName,
					fromAddress: email.fromAddress,
					replyToAddress: email.replyToAddress,
					toAddresses: email.toAddresses,
					ccAddresses: email.ccAddresses,
					externalMessageId,
					externalThreadId,
					snippet: email.snippet,
					normalizedText: email.normalizedText,
					normalizedHtml: email.normalizedHtml,
					contentTruncated: email.contentTruncated,
					attachmentDescriptors: email.attachmentDescriptors,
					hasAttachments: email.hasAttachments,
					attachmentCount: email.attachmentCount,
					sentAt: email.sentAt,
					sentAtOffsetMinutes: undefined,
					receivedAt: email.receivedAt,
					receivedAtOffsetMinutes: undefined,
					processedAt: undefined,
				},
			);

			await ctx.runMutation(internal.ingestion.onMessageIngested, {
				messageId,
			});

			return {
				messageId,
				sourceId: source._id,
				sourceKind: source.kind,
				externalMessageId,
			};
		},
	});

/**
 * Seeds an email whose recorded initial extraction deliberately found zero
 * candidates while the body still contains a grounded item to recover.
 */
export const debugSeedMissedExtractionEmail = internalMutation({
	args: { sourceId: v.id("sources") },
	returns: v.object({
		messageId: v.id("messages"),
		runId: v.id("messageExtractionRuns"),
		subject: v.string(),
	}),
	handler: async (ctx, args) => {
		const source = await ctx.db.get(args.sourceId);
		if (!source) throw new Error("Source not found");
		if (source.kind !== "forwardingEmail") {
			throw new Error("Debug fixture requires a forwarding inbox");
		}

		const now = Date.now();
		const subject = "[Test] Swimming permission slip deadline";
		const messageId = await ctx.db.insert("messages", {
			householdId: source.householdId,
			sourceId: source._id,
			status: "processed",
			subject,
			fromName: "Ms. Rivera",
			fromAddress: "class4@greenfield-primary.example",
			replyToAddress: "class4@greenfield-primary.example",
			toAddresses: [source.forwardingAddress ?? "family@solenne.test"],
			externalMessageId: `debug-missed-${now}`,
			externalThreadId: `debug-missed-thread-${now}`,
			snippet:
				"Please return the signed swimming permission slip by Friday, July 17.",
			normalizedText: [
				"Dear families,",
				"",
				"Year 4 swimming lessons begin next week.",
				"Please return the signed swimming permission slip by Friday, July 17, 2026.",
				"The form can be handed to Ms. Rivera at morning drop-off.",
				"",
				"Kind regards,",
				"Ms. Rivera",
			].join("\n"),
			contentTruncated: false,
			hasAttachments: false,
			attachmentCount: 0,
			sentAt: now - 60_000,
			receivedAt: now,
			processedAt: now,
		});

		await ctx.runMutation(internal.email_usage.reserveEmailProcessingCapacity, {
			messageId,
			householdId: source.householdId,
			nowTs: now,
		});
		await ctx.runMutation(internal.email_usage.completeEmailProcessingUsage, {
			messageId,
			nowTs: now,
		});

		const runId = await ctx.db.insert("messageExtractionRuns", {
			messageId,
			householdId: source.householdId,
			sourceId: source._id,
			provider: "debug-fixture",
			model: "forced-zero-candidate",
			promptVersion: "debug-missed-extraction-v1",
			inputHash: `debug-missed-${now}`,
			status: "completed",
			noExtractionReason: "no_actionable_items_found",
			startedAt: now - 1_000,
			finishedAt: now,
			candidateCount: 0,
		});

		await ctx.db.patch(source._id, {
			lastReceivedAt: now,
			updatedAt: now,
		});

		return { messageId, runId, subject };
	},
});

export const debugSeedReprocessAcceptanceEmails = internalMutation({
	args: { sourceId: v.id("sources") },
	returns: v.array(
		v.object({
			messageId: v.id("messages"),
			runId: v.id("messageExtractionRuns"),
			subject: v.string(),
			expectedOutcome: v.union(
				v.literal("payment_candidate"),
				v.literal("no_candidates"),
			),
		}),
	),
	handler: async (ctx, args) => {
		const source = await ctx.db.get(args.sourceId);
		if (!source) throw new Error("Source not found");
		if (source.kind !== "forwardingEmail") {
			throw new Error("Debug fixture requires a forwarding inbox");
		}

		const now = Date.now();
		const fixtures = [
			{
				subject: "[Test] Camp fee due Friday",
				snippet: "Please pay the $25 camp fee by Friday, July 17.",
				normalizedText: [
					"Dear parents,",
					"",
					"Please pay the $25 Year 4 camp fee by Friday, July 17, 2026.",
					"Payment can be made through the school portal.",
					"",
					"Thank you,",
					"Greenfield Primary Office",
				].join("\n"),
				expectedOutcome: "payment_candidate" as const,
			},
			{
				subject: "[Test] School library opening-hours update",
				snippet:
					"The school library will be closed on Monday and reopen Tuesday.",
				normalizedText: [
					"Dear families,",
					"",
					"For your information, the school library will be closed on Monday, July 20, 2026 for staff training.",
					"It will reopen with normal hours on Tuesday, July 21, 2026.",
					"No action is required from families.",
					"",
					"Kind regards,",
					"Greenfield Primary Office",
				].join("\n"),
				expectedOutcome: "no_candidates" as const,
			},
		];

		const seeded = [];
		for (const [index, fixture] of fixtures.entries()) {
			const receivedAt = now + index;
			const messageId = await ctx.db.insert("messages", {
				householdId: source.householdId,
				sourceId: source._id,
				status: "processed",
				subject: fixture.subject,
				fromName: "Greenfield Primary Office",
				fromAddress: "office@greenfield-primary.example",
				replyToAddress: "office@greenfield-primary.example",
				toAddresses: [source.forwardingAddress ?? "family@solenne.test"],
				externalMessageId: `debug-reprocess-${now}-${index}`,
				externalThreadId: `debug-reprocess-thread-${now}-${index}`,
				snippet: fixture.snippet,
				normalizedText: fixture.normalizedText,
				contentTruncated: false,
				hasAttachments: false,
				attachmentCount: 0,
				sentAt: receivedAt - 60_000,
				receivedAt,
				processedAt: receivedAt,
			});

			await ctx.runMutation(
				internal.email_usage.reserveEmailProcessingCapacity,
				{
					messageId,
					householdId: source.householdId,
					nowTs: receivedAt,
				},
			);
			await ctx.runMutation(internal.email_usage.completeEmailProcessingUsage, {
				messageId,
				nowTs: receivedAt,
			});

			const runId = await ctx.db.insert("messageExtractionRuns", {
				messageId,
				householdId: source.householdId,
				sourceId: source._id,
				provider: "debug-fixture",
				model: "forced-zero-candidate",
				promptVersion: "debug-reprocess-acceptance-v1",
				inputHash: `debug-reprocess-${now}-${index}`,
				status: "completed",
				noExtractionReason:
					fixture.expectedOutcome === "no_candidates"
						? "no_actionable_items_found"
						: "no_candidates_found",
				startedAt: receivedAt - 1_000,
				finishedAt: receivedAt,
				candidateCount: 0,
			});

			seeded.push({
				messageId,
				runId,
				subject: fixture.subject,
				expectedOutcome: fixture.expectedOutcome,
			});
		}

		await ctx.db.patch(source._id, {
			lastReceivedAt: now + fixtures.length - 1,
			updatedAt: now + fixtures.length - 1,
		});
		return seeded;
	},
});
