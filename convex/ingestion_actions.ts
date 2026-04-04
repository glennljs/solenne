"use node";

import { createHash } from "node:crypto";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction } from "./_generated/server";
import {
	buildCandidateFingerprint,
	dedupeCandidates,
	EXTRACTION_PROMPT_VERSION,
	parseExtractionResponse,
} from "./lib/email_extraction";
import { canonicalizeMessageForExtractionNode } from "./lib/email_extraction_node";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_PROVIDER = "openrouter";
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

type ExtractionProvider = {
	provider: string;
	model: string;
	extractCandidates: (input: {
		extractionText: string;
	}) => Promise<{ rawText: string; payload: unknown }>;
};

type ChatCompletionResponse = {
	choices?: Array<{
		message?: {
			content?:
				| string
				| Array<{
						type?: string;
						text?: string;
				  }>;
		};
	}>;
};

function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value) {
		throw new Error(`Missing required environment variable: ${name}`);
	}
	return value;
}

function hashString(value: string): string {
	return createHash("sha256").update(value).digest("hex");
}

function getMessageContent(response: ChatCompletionResponse): string {
	const content = response.choices?.[0]?.message?.content;
	if (typeof content === "string") return content;
	if (Array.isArray(content)) {
		return content
			.map((part) => (part.type === "text" ? (part.text ?? "") : ""))
			.join("")
			.trim();
	}
	throw new Error("Provider response is missing message content");
}

function getRequestTimeoutMs(): number {
	const raw = process.env.EMAIL_EXTRACTION_TIMEOUT_MS;
	if (!raw) return DEFAULT_REQUEST_TIMEOUT_MS;
	const parsed = Number(raw);
	return Number.isFinite(parsed) && parsed > 0
		? parsed
		: DEFAULT_REQUEST_TIMEOUT_MS;
}

function shouldLogRawResponse(): boolean {
	return process.env.EMAIL_EXTRACTION_LOG_RAW_RESPONSE === "true";
}

function getExtractionSchema() {
	return {
		name: "email_extraction_response",
		strict: true,
		schema: {
			type: "object",
			additionalProperties: false,
			required: ["candidates"],
			properties: {
				candidates: {
					type: "array",
					items: {
						type: "object",
						additionalProperties: false,
						required: [
							"actionability",
							"itemType",
							"title",
							"summary",
							"location",
							"dueAtIso",
							"startAtIso",
							"endAtIso",
							"allDay",
							"confidenceScore",
							"requiresReview",
							"evidenceText",
						],
						properties: {
							actionability: {
								type: "string",
								enum: ["action", "fyi"],
							},
							itemType: {
								type: "string",
								enum: [
									"task",
									"event",
									"deadline",
									"payment",
									"form",
									"pickup",
									"bring",
									"other",
								],
							},
							title: { type: "string" },
							summary: { type: ["string", "null"] },
							location: { type: ["string", "null"] },
							dueAtIso: { type: ["string", "null"] },
							startAtIso: { type: ["string", "null"] },
							endAtIso: { type: ["string", "null"] },
							allDay: { type: ["boolean", "null"] },
							confidenceScore: { type: ["number", "null"] },
							requiresReview: { type: "boolean" },
							evidenceText: { type: ["string", "null"] },
						},
					},
				},
			},
		},
	};
}

function buildPrompt(extractionText: string): string {
	return [
		"You extract household coordination candidates from inbound emails.",
		"Return JSON only.",
		'Always return an object with a top-level "candidates" array.',
		"Work in 5 steps.",
		'Step 1: Decide whether the email is actionable. If it does not contain a concrete household action, obligation, or schedule change, return {"candidates":[]}.',
		"Step 2: Identify only concrete obligations or schedule changes the household may need to do, remember, pay, bring, sign, reply to, attend, pick up, or drop off.",
		"Step 3: Classify each candidate into the correct itemType.",
		"Step 4: Fill only grounded fields. Use null when the email does not support a field.",
		"Step 5: Before returning, remove speculative, duplicate, or context-only candidates.",
		'If the email is purely informational, marketing, spam, a generic newsletter, a receipt, a product update, a social prompt, or an FYI with no concrete household action or schedule change, return {"candidates":[]}.',
		"Return every meaningful item a household may need to review, track, or act on.",
		"Do not create candidates from reminders, background details, explanatory notes, arrival advice, seating notes, doors-open notes, venue flow, or other context unless that sentence itself creates a separate household obligation.",
		'Do not create candidates like "watch for an update", "check for the final timing note", "follow up later", or "review this email" unless the email explicitly instructs the household to do that exact action.',
		"Create standalone candidates only. Do not attempt change detection, threading, or supersession.",
		"Do not collapse multiple obligations into one summary candidate.",
		"If one email contains an event plus a deadline plus something to bring plus a form to complete, return separate candidates for each.",
		"Prefer complete coverage of meaningful operational details over brevity, but do not invent facts that are not grounded in the email.",
		"Use these exact field names in every candidate object: actionability, itemType, title, summary, location, dueAtIso, startAtIso, endAtIso, allDay, confidenceScore, requiresReview, evidenceText.",
		'Use actionability="action" for concrete obligations or schedule changes the household is expected to act on.',
		'Use actionability="fyi" only for semantically relevant but optional items you still choose to surface.',
		"Use these itemType values only: task, event, deadline, payment, form, pickup, bring, other.",
		"Do not use alternate keys like type, kind, category, name, description, or place.",
		"Type selection rules:",
		"- task: reply, confirm, send, update, choose, or similar direct action when it is not primarily a form or payment.",
		"- form: complete, sign, register, RSVP through a form, waiver, permission slip, or similar document/form flow.",
		"- payment: pay a fee, contribution, invoice, deposit, or other monetary obligation.",
		"- pickup: explicit instruction about where or when to collect or drop off someone.",
		"- bring: pack, bring, wear, or carry items for the same outing or activity.",
		"- event: attendable event or schedule change that the household should know about.",
		"- deadline: use only when the email states a due date or cutoff but does not name a more concrete underlying action or object.",
		"When the email asks the household to reply, confirm, send, submit, update, choose, register, or return something, preserve that action in the title instead of rewriting it into a generic deadline or description.",
		"Only create pickup or drop-off candidates when the email explicitly tells the household where or when to collect or deliver someone. Do not infer pickup from general event ending details, backstage logistics, or venue flow.",
		"For reply chains and updates, use the newest visible explicit instruction first. Ignore older quoted instructions unless the latest visible message clearly repeats or confirms them.",
		"Preserve the email's actual granularity. Create separate candidates for genuinely separate obligations like an event plus a fee plus a form plus a pickup instruction.",
		"Keep a single grouped packing or supply list as one bring candidate unless the email clearly presents the items as separate independent obligations.",
		"When the email is messy, abbreviated, or ungrammatical, rewrite titles and summaries into natural language that preserves the original meaning and operational detail.",
		"Use concise canonical titles that preserve the real obligation and the most useful identifying detail. Avoid speculative rewrites.",
		"Summary should be a short grounded restatement of the obligation. It may be null if the title already captures the obligation and there is no important grounded detail to add.",
		"Set requiresReview to true when timing, ownership, or meaning is ambiguous.",
		"Use ISO-8601 timestamps when the email gives enough information to infer them. Otherwise return null.",
		"For date-only deadlines on forms, payments, tasks, or similar obligations, use dueAtIso and a consistent end-of-day timestamp. Do not set allDay to true for those deadline-style items unless the email explicitly describes an all-day schedule.",
		"For date-only events, you may use allDay=true with date-level event timestamps.",
		"Anchor relative dates like today, tomorrow, tonight, and next Friday to the email timestamps when the intended calendar date is unambiguous. If not, leave the timestamp null and set requiresReview to true.",
		"Set requiresReview to true when timing, ownership, whether something is required vs optional, or the underlying meaning is ambiguous.",
		"If the email contains conflicting time statements, approximate wording like around/about, or an unresolved schedule change, still extract the main item but set requiresReview to true.",
		"If a note suggests a contribution, donation, or possible payment but does not clearly establish that it is required, still extract it only if it looks operationally relevant and set requiresReview to true.",
		"Location should be null unless the email gives an explicit place that is operationally useful for the candidate.",
		"Prefer evidenceText that directly quotes the specific phrase that justified the candidate.",
		"evidenceText should be a short contiguous quote from one span of the email. Do not combine distant phrases or paraphrase.",
		"Self-check before returning:",
		"- Remove any candidate that is only context, logistics, or background.",
		"- Remove any candidate that the household could not actually act on.",
		"- Remove duplicates and speculative follow-ups.",
		"Keep evidenceText short and grounded in the email.",
		"Examples:",
		'Non-actionable newsletter -> {"candidates":[]}',
		'Informational logistics only -> {"candidates":[]}',
		'Grouped packing list -> {"candidates":[{"actionability":"action","itemType":"bring","title":"Bring hat, lunch, and water bottle","summary":"Items needed for the trip","location":null,"dueAtIso":null,"startAtIso":null,"endAtIso":null,"allDay":null,"confidenceScore":0.9,"requiresReview":false,"evidenceText":"bring a hat, lunch, and water bottle"}]}',
		'Ambiguous optional contribution -> {"candidates":[{"actionability":"action","itemType":"payment","title":"Possible $12 science lab contribution","summary":"Suggested contribution for science lab materials","location":null,"dueAtIso":null,"startAtIso":null,"endAtIso":null,"allDay":null,"confidenceScore":0.6,"requiresReview":true,"evidenceText":"If you are able to contribute around $12 for materials"}]}',
		'Event with arrival note -> {"candidates":[{"actionability":"action","itemType":"event","title":"Year 3 concert","summary":"School concert on Tuesday, 23 April","location":"school hall","dueAtIso":null,"startAtIso":"2026-04-23T19:00:00.000Z","endAtIso":null,"allDay":false,"confidenceScore":0.95,"requiresReview":false,"evidenceText":"Year 3 concert on Tuesday, 23 April at 7:00 PM in the school hall"}]}',
		'Form with due date -> {"candidates":[{"actionability":"action","itemType":"form","title":"Return signed permission slip","summary":"Permission slip due Friday, 12 April","location":null,"dueAtIso":"2026-04-12T23:59:00.000Z","startAtIso":null,"endAtIso":null,"allDay":false,"confidenceScore":0.91,"requiresReview":false,"evidenceText":"Please return the signed permission slip by Friday, 12 April"}]}',
		'Conflicting event timing -> {"candidates":[{"actionability":"action","itemType":"event","title":"Spring choir concert","summary":"Concert on Thursday, April 18 at 6:00 PM","location":null,"dueAtIso":null,"startAtIso":"2026-04-18T18:00:00.000Z","endAtIso":null,"allDay":false,"confidenceScore":0.78,"requiresReview":true,"evidenceText":"The spring choir concert will be on Thursday, April 18 at 6:00 PM"}]}',
		'Bad-English event and bring list -> {"candidates":[{"actionability":"action","itemType":"event","title":"Soccer game at east field","summary":"Game is tomorrow morning at east field","location":"east field","dueAtIso":null,"startAtIso":"2026-04-02T08:15:00+08:00","endAtIso":null,"allDay":false,"confidenceScore":0.89,"requiresReview":false,"evidenceText":"game tmrw at east field 8:15am"},{"actionability":"action","itemType":"bring","title":"Bring shin guards, water bottle, and blue jersey","summary":"Needed items for the game","location":null,"dueAtIso":null,"startAtIso":null,"endAtIso":null,"allDay":null,"confidenceScore":0.92,"requiresReview":false,"evidenceText":"pls bring shin guards, water botle and the blue jersey"}]}',
		'Reply-chain pickup update -> {"candidates":[{"actionability":"action","itemType":"pickup","title":"Pick up children at the side gate at 4:15 PM","summary":"Latest pickup instruction changes the location and time","location":"side gate","dueAtIso":null,"startAtIso":"2026-04-01T16:15:00+08:00","endAtIso":null,"allDay":false,"confidenceScore":0.91,"requiresReview":true,"evidenceText":"Please come to the side gate at 4:15 PM today."}]}',
		'Reply request with due date -> {"candidates":[{"actionability":"action","itemType":"task","title":"Reply if your child can attend orientation","summary":"Reply by Monday to confirm attendance","location":null,"dueAtIso":"2026-04-07T23:59:00.000Z","startAtIso":null,"endAtIso":null,"allDay":false,"confidenceScore":0.86,"requiresReview":false,"evidenceText":"Please reply by Monday if your child can attend orientation"}]}',
		'Ambiguous pickup shift -> {"candidates":[{"actionability":"action","itemType":"pickup","title":"Possible earlier pickup window","summary":"Pickup timing may move earlier, but the final time is not yet confirmed","location":null,"dueAtIso":null,"startAtIso":null,"endAtIso":null,"allDay":null,"confidenceScore":0.61,"requiresReview":true,"evidenceText":"We may need to shift the pickup window a little earlier"}]}',
		'Subject/snippet-only payment -> {"candidates":[{"actionability":"action","itemType":"payment","title":"Invoice due Monday","summary":"Invoice #4821 is due Monday","location":null,"dueAtIso":"2026-04-20T23:59:00.000Z","startAtIso":null,"endAtIso":null,"allDay":false,"confidenceScore":0.73,"requiresReview":true,"evidenceText":"Invoice #4821 is due Monday"}]}',
		"Example output for a single email with multiple facts:",
		'{"candidates":[{"actionability":"action","itemType":"event","title":"Year 4 science field trip","summary":"Field trip to Botanic Gardens","location":"Botanic Gardens","dueAtIso":null,"startAtIso":"2026-04-16T09:00:00Z","endAtIso":null,"allDay":false,"confidenceScore":0.84,"requiresReview":true,"evidenceText":"Field trip to Botanic Gardens on Tuesday, April 16"},{"actionability":"action","itemType":"form","title":"Return signed field trip permission slip","summary":"Permission slip required for the Year 4 science field trip","location":null,"dueAtIso":"2026-04-12T23:59:00Z","startAtIso":null,"endAtIso":null,"allDay":false,"confidenceScore":0.78,"requiresReview":true,"evidenceText":"Permission slip due Friday, April 12"},{"actionability":"action","itemType":"bring","title":"Pack a sun hat and water bottle","summary":"Items required for the field trip","location":null,"dueAtIso":null,"startAtIso":null,"endAtIso":null,"allDay":null,"confidenceScore":0.76,"requiresReview":false,"evidenceText":"Students should bring a hat and water bottle"}]}',
		"",
		"Email:",
		extractionText,
	].join("\n");
}

function getOpenRouterProvider(): ExtractionProvider {
	const apiKey = requireEnv("OPENROUTER_API_KEY");
	const model = requireEnv("OPENROUTER_MODEL");
	const baseUrl = process.env.OPENROUTER_BASE_URL ?? OPENROUTER_BASE_URL;

	return {
		provider: "openrouter",
		model,
		extractCandidates: async ({ extractionText }) => {
			const controller = new AbortController();
			const timeout = setTimeout(
				() => controller.abort(),
				getRequestTimeoutMs(),
			);
			let response: Response;
			try {
				response = await fetch(`${baseUrl}/chat/completions`, {
					method: "POST",
					headers: {
						Authorization: `Bearer ${apiKey}`,
						"Content-Type": "application/json",
					},
					signal: controller.signal,
					body: JSON.stringify({
						model,
						temperature: 0.1,
						messages: [
							{
								role: "system",
								content:
									"You are a precise extraction system. Return a JSON object that matches the provided schema.",
							},
							{
								role: "user",
								content: buildPrompt(extractionText),
							},
						],
						response_format: {
							type: "json_schema",
							json_schema: getExtractionSchema(),
						},
					}),
				});
			} finally {
				clearTimeout(timeout);
			}

			if (!response.ok) {
				const details = await response.text();
				throw new Error(
					`OpenRouter extraction failed: ${response.status} ${details}`,
				);
			}

			const payload = (await response.json()) as ChatCompletionResponse;
			const content = getMessageContent(payload);
			return {
				rawText: content,
				payload: JSON.parse(content) as unknown,
			};
		},
	};
}

function getProvider(): ExtractionProvider {
	const provider = process.env.EMAIL_EXTRACTION_PROVIDER ?? DEFAULT_PROVIDER;
	if (provider === "openrouter") {
		return getOpenRouterProvider();
	}
	throw new Error(`Unsupported extraction provider: ${provider}`);
}

export const processMessageExtraction = internalAction({
	args: { messageId: v.id("messages") },
	returns: v.null(),
	handler: async (ctx, args) => {
		console.log("[email-extraction] process start", {
			messageId: args.messageId,
		});
		const message = await ctx.runQuery(
			internal.ingestion.getMessageForExtraction,
			{
				messageId: args.messageId,
			},
		);
		if (!message || message.status === "archived") {
			console.log("[email-extraction] skipped missing-or-archived", {
				messageId: args.messageId,
			});
			return null;
		}

		const provider = getProvider();
		const canonicalized = canonicalizeMessageForExtractionNode({
			subject: message.subject,
			fromName: message.fromName,
			fromAddress: message.fromAddress,
			snippet: message.snippet,
			normalizedText: message.normalizedText,
			normalizedHtml: message.normalizedHtml,
			sentAt: message.sentAt,
			receivedAt: message.receivedAt,
		});
		const inputHash = hashString(canonicalized.extractionText);

		const existingRun = await ctx.runQuery(
			internal.ingestion.getExistingRunForInput,
			{
				messageId: args.messageId,
				provider: provider.provider,
				model: provider.model,
				promptVersion: EXTRACTION_PROMPT_VERSION,
				inputHash,
			},
		);
		if (existingRun) {
			console.log("[email-extraction] skipped existing run", {
				messageId: args.messageId,
				runId: existingRun._id,
				status: existingRun.status,
			});
			return null;
		}

		const startedAt = Date.now();
		const runId: Id<"messageExtractionRuns"> = await ctx.runMutation(
			internal.ingestion.startExtractionRun,
			{
				messageId: message._id,
				householdId: message.householdId,
				sourceId: message.sourceId,
				provider: provider.provider,
				model: provider.model,
				promptVersion: EXTRACTION_PROMPT_VERSION,
				inputHash,
				startedAt,
			},
		);
		console.log("[email-extraction] run started", {
			messageId: message._id,
			runId,
			provider: provider.provider,
			model: provider.model,
			inputLength: canonicalized.extractionText.length,
		});

		try {
			const providerResult =
				canonicalized.extractionText.length === 0
					? { rawText: '{"candidates":[]}', payload: { candidates: [] } }
					: await provider.extractCandidates(canonicalized);
			if (shouldLogRawResponse()) {
				console.log("[email-extraction] raw llm response", {
					messageId: message._id,
					runId,
					provider: provider.provider,
					model: provider.model,
					rawText: providerResult.rawText,
				});
			}
			const parsedCandidates = parseExtractionResponse(providerResult.payload);
			const dedupedCandidates = dedupeCandidates(
				parsedCandidates,
				(candidate) => hashString(buildCandidateFingerprint(candidate)),
			).slice(0, 25);
			console.log("[email-extraction] provider completed", {
				messageId: message._id,
				runId,
				candidateCount: dedupedCandidates.length,
			});

			await ctx.runMutation(internal.ingestion.completeExtractionRun, {
				runId,
				messageId: message._id,
				candidates: dedupedCandidates,
				finishedAt: Date.now(),
			});
			console.log("[email-extraction] run completed", {
				messageId: message._id,
				runId,
			});
			return null;
		} catch (error) {
			const messageText =
				error instanceof Error ? error.message : "email_extraction_failed";
			console.error("[email-extraction] run failed", {
				messageId: message._id,
				runId,
				errorMessage: messageText,
			});
			await ctx.runMutation(internal.ingestion.failExtractionRun, {
				runId,
				messageId: message._id,
				errorMessage: messageText,
				finishedAt: Date.now(),
			});
			throw error;
		}
	},
});
