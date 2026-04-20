import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction } from "./_generated/server";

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
