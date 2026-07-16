"use node";

import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type ActionCtx, env, internalAction } from "./_generated/server";
import { isBillingEnforcementEnabled } from "./billing";
import { captureAiGeneration } from "./lib/llm_analytics";

const RESEND_API_BASE_URL = "https://api.resend.com";
const OPENROUTER_API_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_OPENROUTER_ATTACHMENT_MODEL = "google/gemini-2.5-flash-lite";
const DEFAULT_OPENROUTER_PDF_ENGINE = "native";
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;
const MAX_PROCESSABLE_ATTACHMENTS_PER_MESSAGE = 5;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_PDF_BYTES = 50 * 1024 * 1024;
const MIN_INLINE_ASSET_BYTES = 20 * 1024;
const MAX_EXTRACTED_TEXT_LENGTH = 4_000;
const MAX_SUMMARY_LENGTH = 1_000;

type AttachmentSkipReason =
	| "unsupported_type"
	| "likely_inline_asset"
	| "too_large"
	| "image_cap_exhausted"
	| "fetch_failed"
	| "provider_failed"
	| "other";

type AttachmentMetadata = {
	providerAttachmentId: string;
	filename?: string;
	contentType?: string;
	contentDisposition?: string;
	contentId?: string;
	byteSize?: number;
	downloadUrl?: string;
};

type ResendAttachmentListResponse = {
	data?: Array<{
		id: string;
		filename?: string | null;
		size?: number | null;
		content_type?: string | null;
		content_disposition?: string | null;
		content_id?: string | null;
		download_url?: string | null;
		expires_at?: string | null;
	}>;
};

type GeminiImagePayload = {
	visibleText?: string | null;
	summary?: string | null;
	confidenceScore?: number | null;
	hasHouseholdPlanningContent?: boolean | null;
};

type AttachmentExtractionProvider = {
	provider: string;
	model: string;
	extractAttachment: (args: {
		attachment: AttachmentMetadata;
		bytes: ArrayBuffer;
		contentType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
	}) => Promise<{
		provider: string;
		model: string;
		extractedText?: string;
		summary?: string;
		confidenceScore?: number;
		usage?: AttachmentUsage;
		httpStatus?: number;
	}>;
};

type AttachmentUsage = {
	inputTokens?: number;
	outputTokens?: number;
	totalCostUsd?: number;
};

export type AttachmentReprocessResult =
	| {
			status: "completed";
			attachmentCount: number;
	  }
	| {
			status: "unavailable";
			attachmentCount: 0;
	  }
	| {
			status: "skipped";
			reason:
				| "message_not_found"
				| "archived"
				| "no_attachments"
				| "missing_external_message_id";
			attachmentCount: 0;
	  };

type OpenRouterChatCompletionResponse = {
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
	usage?: {
		prompt_tokens?: number;
		completion_tokens?: number;
		cost?: number;
	};
};

function hashBytes(bytes: ArrayBuffer, prefix: string): string {
	return createHash("sha256")
		.update(prefix)
		.update(Buffer.from(bytes))
		.digest("hex");
}

function normalizeOptionalString(value: string | null | undefined) {
	const trimmed = value?.trim();
	return trimmed ? trimmed : undefined;
}

function clampText(value: unknown, maxLength: number): string | undefined {
	if (typeof value !== "string") return undefined;
	const normalized = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
	if (!normalized) return undefined;
	return normalized.slice(0, maxLength);
}

function normalizeConfidence(value: unknown): number | undefined {
	if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
	if (value < 0) return 0;
	if (value > 1) return 1;
	return value;
}

function getRequestTimeoutMs(): number {
	const raw = env.GEMINI_IMAGE_PROCESSING_TIMEOUT_MS;
	if (!raw) return DEFAULT_REQUEST_TIMEOUT_MS;
	const parsed = Number(raw);
	return Number.isFinite(parsed) && parsed > 0
		? parsed
		: DEFAULT_REQUEST_TIMEOUT_MS;
}

function getOpenRouterAttachmentModel(): string {
	return env.OPENROUTER_ATTACHMENT_MODEL ?? DEFAULT_OPENROUTER_ATTACHMENT_MODEL;
}

function isSupportedImageContentType(
	contentType: string | undefined,
): contentType is "image/jpeg" | "image/png" | "image/webp" {
	return (
		contentType === "image/jpeg" ||
		contentType === "image/png" ||
		contentType === "image/webp"
	);
}

function isSupportedPdfContentType(
	contentType: string | undefined,
): contentType is "application/pdf" {
	return contentType === "application/pdf";
}

function isSupportedContentType(
	contentType: string | undefined,
): contentType is
	| "image/jpeg"
	| "image/png"
	| "image/webp"
	| "application/pdf" {
	return (
		isSupportedImageContentType(contentType) ||
		isSupportedPdfContentType(contentType)
	);
}

function looksLikeInlineAsset(attachment: AttachmentMetadata): boolean {
	if (isSupportedPdfContentType(attachment.contentType)) return false;
	const filename = attachment.filename?.toLowerCase() ?? "";
	const contentDisposition = attachment.contentDisposition?.toLowerCase();
	const byteSize = attachment.byteSize ?? Number.POSITIVE_INFINITY;
	if (byteSize <= 2_500) return true;
	if (
		contentDisposition === "inline" &&
		byteSize <= MIN_INLINE_ASSET_BYTES &&
		attachment.contentId
	) {
		return true;
	}
	return /\b(logo|icon|spacer|tracking|pixel|signature|facebook|instagram|linkedin|twitter|x-icon)\b/.test(
		filename,
	);
}

function getSkipReason(
	attachment: AttachmentMetadata,
	index: number,
): AttachmentSkipReason | undefined {
	if (index >= MAX_PROCESSABLE_ATTACHMENTS_PER_MESSAGE) return "other";
	if (!isSupportedContentType(attachment.contentType)) {
		return "unsupported_type";
	}
	const maxBytes = isSupportedPdfContentType(attachment.contentType)
		? MAX_PDF_BYTES
		: MAX_IMAGE_BYTES;
	if ((attachment.byteSize ?? 0) > maxBytes) return "too_large";
	if (looksLikeInlineAsset(attachment)) return "likely_inline_asset";
	return undefined;
}

async function fetchJson<T>(url: string, init: RequestInit): Promise<T> {
	const response = await fetch(url, init);
	if (!response.ok) {
		const details = await response.text();
		throw new Error(`Request failed: ${response.status} ${details}`);
	}
	return (await response.json()) as T;
}

async function listResendAttachments(
	emailId: string,
): Promise<AttachmentMetadata[]> {
	const payload = await fetchJson<ResendAttachmentListResponse>(
		`${RESEND_API_BASE_URL}/emails/receiving/${emailId}/attachments`,
		{
			method: "GET",
			headers: {
				Authorization: `Bearer ${env.RESEND_API_KEY}`,
			},
		},
	);
	return (payload.data ?? []).map((attachment) => ({
		providerAttachmentId: attachment.id,
		filename: normalizeOptionalString(attachment.filename),
		contentType: normalizeOptionalString(attachment.content_type),
		contentDisposition: normalizeOptionalString(attachment.content_disposition),
		contentId: normalizeOptionalString(attachment.content_id),
		byteSize:
			typeof attachment.size === "number" && Number.isFinite(attachment.size)
				? attachment.size
				: undefined,
		downloadUrl: normalizeOptionalString(attachment.download_url),
	}));
}

async function downloadAttachment(attachment: AttachmentMetadata) {
	if (!attachment.downloadUrl) {
		throw new Error("Attachment is missing download_url");
	}
	const response = await fetch(attachment.downloadUrl);
	if (!response.ok) {
		const details = await response.text();
		throw new Error(
			`Attachment download failed: ${response.status} ${details}`,
		);
	}
	return await response.arrayBuffer();
}

function buildGeminiPrompt(attachment: AttachmentMetadata): string {
	const isPdf = isSupportedPdfContentType(attachment.contentType);
	const filename =
		attachment.filename ?? (isPdf ? "PDF attachment" : "image attachment");
	return [
		"You extract useful household planning text from attachments forwarded by families.",
		"Transcribe visible text faithfully, then summarize only household-relevant planning content such as events, dates, deadlines, forms, payments, bring lists, pickup/drop-off instructions, schedules, or RSVP details.",
		"Do not invent facts. If the attachment is a logo, signature, decorative graphic, blank document, or has no household planning content, set hasHouseholdPlanningContent to false and use null for visibleText and summary.",
		"Return JSON only with visibleText, summary, confidenceScore, and hasHouseholdPlanningContent.",
		`Attachment filename: ${filename}`,
		attachment.contentType
			? `Attachment content type: ${attachment.contentType}`
			: undefined,
	]
		.filter(Boolean)
		.join("\n");
}

function getOpenRouterMessageContent(
	response: OpenRouterChatCompletionResponse,
): string {
	const content = response.choices?.[0]?.message?.content;
	if (typeof content === "string") return content;
	if (Array.isArray(content)) {
		return content
			.map((part) => (part.type === "text" ? (part.text ?? "") : ""))
			.join("")
			.trim();
	}
	throw new Error("OpenRouter attachment response is missing message content");
}

function parseAttachmentJsonText(text: string): GeminiImagePayload {
	const trimmed = text.trim();
	if (!trimmed) throw new Error("Attachment response is empty");
	try {
		return JSON.parse(trimmed) as GeminiImagePayload;
	} catch {
		const match = trimmed.match(/\{[\s\S]*\}/);
		if (!match) throw new Error("Attachment response is not JSON");
		return JSON.parse(match[0]) as GeminiImagePayload;
	}
}

function normalizeAttachmentPayload(payload: GeminiImagePayload) {
	const hasPlanningContent = payload.hasHouseholdPlanningContent === true;
	return {
		extractedText: hasPlanningContent
			? clampText(payload.visibleText, MAX_EXTRACTED_TEXT_LENGTH)
			: undefined,
		summary: hasPlanningContent
			? clampText(payload.summary, MAX_SUMMARY_LENGTH)
			: undefined,
		confidenceScore: normalizeConfidence(payload.confidenceScore),
	};
}

function buildOpenRouterContentPart(args: {
	attachment: AttachmentMetadata;
	bytes: ArrayBuffer;
	contentType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
}) {
	const dataUrl = `data:${args.contentType};base64,${Buffer.from(args.bytes).toString("base64")}`;
	if (isSupportedPdfContentType(args.contentType)) {
		return {
			type: "file",
			file: {
				filename: args.attachment.filename ?? "attachment.pdf",
				file_data: dataUrl,
			},
		};
	}
	return {
		type: "image_url",
		image_url: {
			url: dataUrl,
		},
	};
}

function getAttachmentResponseSchema() {
	return {
		name: "attachment_extraction_response",
		strict: true,
		schema: {
			type: "object",
			additionalProperties: false,
			required: [
				"visibleText",
				"summary",
				"confidenceScore",
				"hasHouseholdPlanningContent",
			],
			properties: {
				visibleText: { type: ["string", "null"] },
				summary: { type: ["string", "null"] },
				confidenceScore: { type: ["number", "null"] },
				hasHouseholdPlanningContent: { type: "boolean" },
			},
		},
	};
}

function getAttachmentProvider(): AttachmentExtractionProvider {
	const apiKey = env.OPENROUTER_API_KEY;
	const model = getOpenRouterAttachmentModel();
	const baseUrl = env.OPENROUTER_BASE_URL ?? OPENROUTER_API_BASE_URL;

	return {
		provider: "openrouter",
		model,
		extractAttachment: async ({ attachment, bytes, contentType }) => {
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
						temperature: 0,
						messages: [
							{
								role: "user",
								content: [
									{ type: "text", text: buildGeminiPrompt(attachment) },
									buildOpenRouterContentPart({
										attachment,
										bytes,
										contentType,
									}),
								],
							},
						],
						...(isSupportedPdfContentType(contentType)
							? {
									plugins: [
										{
											id: "file-parser",
											pdf: {
												engine:
													env.OPENROUTER_PDF_ENGINE ??
													DEFAULT_OPENROUTER_PDF_ENGINE,
											},
										},
									],
								}
							: {}),
						response_format: {
							type: "json_schema",
							json_schema: getAttachmentResponseSchema(),
						},
						// Return token usage and real USD cost for LLM analytics.
						usage: { include: true },
					}),
				});
			} finally {
				clearTimeout(timeout);
			}

			if (!response.ok) {
				const details = await response.text();
				throw new Error(
					`OpenRouter attachment extraction failed: ${response.status} ${details}`,
				);
			}

			const responsePayload =
				(await response.json()) as OpenRouterChatCompletionResponse;
			return {
				provider: "openrouter",
				model,
				...normalizeAttachmentPayload(
					parseAttachmentJsonText(getOpenRouterMessageContent(responsePayload)),
				),
				usage: {
					inputTokens: responsePayload.usage?.prompt_tokens,
					outputTokens: responsePayload.usage?.completion_tokens,
					totalCostUsd: responsePayload.usage?.cost,
				},
				httpStatus: response.status,
			};
		},
	};
}

async function processOneAttachment(
	ctx: ActionCtx,
	message: {
		_id: Id<"messages">;
		householdId: Id<"households">;
		sourceId: Id<"sources">;
	},
	attachment: AttachmentMetadata,
	index: number,
	options?: { preserveSkipped?: boolean },
) {
	const nowTs = Date.now();
	const skipReason = getSkipReason(attachment, index);
	const logContext = {
		messageId: message._id,
		providerAttachmentId: attachment.providerAttachmentId,
		filename: attachment.filename,
		contentType: attachment.contentType,
		byteSize: attachment.byteSize,
	};
	const prepared = await ctx.runMutation(
		internal.attachment_extractions.prepareAttachmentExtraction,
		{
			householdId: message.householdId,
			sourceId: message.sourceId,
			messageId: message._id,
			providerAttachmentId: attachment.providerAttachmentId,
			filename: attachment.filename,
			contentType: attachment.contentType,
			contentDisposition: attachment.contentDisposition,
			contentId: attachment.contentId,
			byteSize: attachment.byteSize,
			status: skipReason ? "skipped" : "pending",
			...(skipReason ? { skipReason } : {}),
			preserveSkipped: options?.preserveSkipped,
			nowTs,
		},
	);
	if (skipReason) {
		console.log("[attachment-extraction] attachment skipped", {
			...logContext,
			attachmentExtractionId: prepared.attachmentExtractionId,
			skipReason,
		});
		return;
	}
	if (!prepared.shouldProcess) {
		console.log("[attachment-extraction] attachment skipped existing", {
			...logContext,
			attachmentExtractionId: prepared.attachmentExtractionId,
			status: prepared.status,
		});
		return;
	}

	const reservation = await ctx.runMutation(
		internal.image_usage.reserveImageProcessingCapacity,
		{
			attachmentExtractionId: prepared.attachmentExtractionId,
			householdId: message.householdId,
			nowTs: Date.now(),
		},
	);
	if (!reservation.reserved) {
		await ctx.runMutation(
			internal.attachment_extractions.markAttachmentExtractionCapped,
			{
				attachmentExtractionId: prepared.attachmentExtractionId,
				nowTs: Date.now(),
			},
		);
		console.log("[attachment-extraction] attachment capped", {
			...logContext,
			attachmentExtractionId: prepared.attachmentExtractionId,
			period: reservation.period,
			cap: reservation.cap,
			completedCount: reservation.completedCount,
			reservedCount: reservation.reservedCount,
		});
		return;
	}

	try {
		const provider = getAttachmentProvider();
		const bytes = await downloadAttachment(attachment);
		const contentType = attachment.contentType;
		if (!isSupportedContentType(contentType)) {
			throw new Error("Unsupported attachment content type after download");
		}
		const supportedContentType = contentType;
		const maxBytes = isSupportedPdfContentType(contentType)
			? MAX_PDF_BYTES
			: MAX_IMAGE_BYTES;
		if (bytes.byteLength > maxBytes) {
			throw new Error("Attachment exceeds max byte size");
		}
		const model = provider.model;
		const inputHash = hashBytes(bytes, `${contentType}:${model}:`);
		await ctx.runMutation(
			internal.attachment_extractions.markAttachmentExtractionProcessing,
			{
				attachmentExtractionId: prepared.attachmentExtractionId,
				provider: provider.provider,
				model,
				inputHash,
				nowTs: Date.now(),
			},
		);
		console.log("[attachment-extraction] run started", {
			...logContext,
			attachmentExtractionId: prepared.attachmentExtractionId,
			provider: provider.provider,
			model,
			inputHash,
			inputBytes: bytes.byteLength,
		});
		const generationStartedAt = Date.now();
		const result = await provider.extractAttachment({
			attachment,
			bytes,
			contentType: supportedContentType,
		});
		await captureAiGeneration({
			traceId: prepared.attachmentExtractionId,
			spanName: "attachment_extraction",
			distinctId: `household:${message.householdId}`,
			householdId: message.householdId,
			provider: result.provider,
			model: result.model,
			inputTokens: result.usage?.inputTokens,
			outputTokens: result.usage?.outputTokens,
			totalCostUsd: result.usage?.totalCostUsd,
			httpStatus: result.httpStatus,
			latencyMs: Date.now() - generationStartedAt,
		});
		console.log("[attachment-extraction] provider completed", {
			...logContext,
			attachmentExtractionId: prepared.attachmentExtractionId,
			provider: result.provider,
			model: result.model,
			hasExtractedText: Boolean(result.extractedText),
			hasSummary: Boolean(result.summary),
			confidenceScore: result.confidenceScore,
		});
		await ctx.runMutation(
			internal.attachment_extractions.completeAttachmentExtraction,
			{
				attachmentExtractionId: prepared.attachmentExtractionId,
				extractedText: result.extractedText,
				summary: result.summary,
				confidenceScore: result.confidenceScore,
				finishedAt: Date.now(),
			},
		);
		await ctx.runMutation(internal.image_usage.completeImageProcessingUsage, {
			attachmentExtractionId: prepared.attachmentExtractionId,
			nowTs: Date.now(),
		});
		try {
			await ctx.runMutation(internal.billing_metrics.recordProviderCost, {
				householdId: message.householdId,
				feature: "attachment_extraction",
				provider: result.provider,
				model: result.model,
				inputTokens: result.usage?.inputTokens,
				outputTokens: result.usage?.outputTokens,
				totalCostUsd: result.usage?.totalCostUsd,
				idempotencyKey: `attachment_extraction:${prepared.attachmentExtractionId}`,
				createdAt: Date.now(),
			});
		} catch (error) {
			// Observation-only; a metrics failure must not fail the attachment run.
			console.error("[attachment-extraction] cost metric failed", error);
		}
		console.log("[attachment-extraction] run completed", {
			...logContext,
			attachmentExtractionId: prepared.attachmentExtractionId,
		});
	} catch (error) {
		const errorMessage =
			error instanceof Error ? error.message : "attachment_processing_failed";
		console.error("[attachment-extraction] run failed", {
			...logContext,
			attachmentExtractionId: prepared.attachmentExtractionId,
			errorMessage,
		});
		await captureAiGeneration({
			traceId: prepared.attachmentExtractionId,
			spanName: "attachment_extraction",
			distinctId: `household:${message.householdId}`,
			householdId: message.householdId,
			provider: "openrouter",
			model: getOpenRouterAttachmentModel(),
			isError: true,
			errorMessage,
		});
		await ctx.runMutation(
			internal.attachment_extractions.failAttachmentExtraction,
			{
				attachmentExtractionId: prepared.attachmentExtractionId,
				errorMessage,
				finishedAt: Date.now(),
			},
		);
		await ctx.runMutation(
			internal.image_usage.releaseImageProcessingReservation,
			{
				attachmentExtractionId: prepared.attachmentExtractionId,
				nowTs: Date.now(),
			},
		);
	}
}

/**
 * Re-run attachment discovery and extraction for a manually reprocessed email.
 *
 * The caller owns authorization, billing, and email extraction scheduling. This
 * helper only updates attachment extraction state and deliberately allows a
 * message whose email-level status is `capped` after the caller has validated
 * that it may be reprocessed.
 */
export async function reprocessMessageAttachments(
	ctx: ActionCtx,
	messageId: Id<"messages">,
): Promise<AttachmentReprocessResult> {
	console.log("[attachment-extraction] manual reprocess start", { messageId });
	const message = await ctx.runQuery(
		internal.attachment_extractions.getMessageForAttachmentProcessing,
		{ messageId },
	);
	if (!message) {
		console.log("[attachment-extraction] manual reprocess skipped", {
			messageId,
			reason: "message_not_found",
		});
		return {
			status: "skipped",
			reason: "message_not_found",
			attachmentCount: 0,
		};
	}
	if (message.status === "archived") {
		console.log("[attachment-extraction] manual reprocess skipped", {
			messageId,
			reason: "archived",
		});
		return { status: "skipped", reason: "archived", attachmentCount: 0 };
	}
	if (!message.hasAttachments) {
		console.log("[attachment-extraction] manual reprocess skipped", {
			messageId,
			reason: "no_attachments",
		});
		return {
			status: "skipped",
			reason: "no_attachments",
			attachmentCount: 0,
		};
	}
	if (!message.externalMessageId) {
		console.log("[attachment-extraction] manual reprocess skipped", {
			messageId,
			reason: "missing_external_message_id",
		});
		return {
			status: "skipped",
			reason: "missing_external_message_id",
			attachmentCount: 0,
		};
	}

	let attachments: AttachmentMetadata[];
	try {
		attachments = await listResendAttachments(message.externalMessageId);
	} catch (error) {
		console.error("[attachment-extraction] manual reprocess list failed", {
			messageId,
			errorMessage:
				error instanceof Error ? error.message : "attachment_list_failed",
		});
		return { status: "unavailable", attachmentCount: 0 };
	}

	console.log("[attachment-extraction] manual attachments discovered", {
		messageId,
		attachmentCount: attachments.length,
		processableCount: attachments.filter(
			(attachment, index) => getSkipReason(attachment, index) === undefined,
		).length,
	});
	for (const [index, attachment] of attachments.entries()) {
		await processOneAttachment(ctx, message, attachment, index, {
			preserveSkipped: true,
		});
	}
	console.log("[attachment-extraction] manual reprocess completed", {
		messageId,
		attachmentCount: attachments.length,
	});
	return { status: "completed", attachmentCount: attachments.length };
}

export const processMessageAttachments = internalAction({
	args: { messageId: v.id("messages") },
	returns: v.null(),
	handler: async (ctx, args) => {
		let shouldScheduleExtraction = false;
		console.log("[attachment-extraction] process start", {
			messageId: args.messageId,
		});
		try {
			const message = await ctx.runQuery(
				internal.attachment_extractions.getMessageForAttachmentProcessing,
				{ messageId: args.messageId },
			);
			if (
				!message ||
				message.status === "archived" ||
				message.status === "capped"
			) {
				console.log("[attachment-extraction] skipped missing-or-terminal", {
					messageId: args.messageId,
					status: message?.status,
				});
				return null;
			}
			// Preview extractions bypass the entitlement gate (see
			// processMessageExtraction); individual attachments below still go
			// through the image cap, so a preview degrades to text-only extraction
			// rather than getting stuck as "capped".
			if (isBillingEnforcementEnabled() && !message.previewExtraction) {
				const access = await ctx.runQuery(
					internal.billing.getAccessForHousehold,
					{
						householdId: message.householdId,
					},
				);
				if (!access.canProcessLlm) {
					await ctx.runMutation(internal.ingestion.markMessageBillingBlocked, {
						messageId: args.messageId,
						nowTs: Date.now(),
					});
					console.log("[attachment-extraction] skipped billing blocked", {
						messageId: args.messageId,
					});
					return null;
				}
			}
			shouldScheduleExtraction = true;
			if (!message.hasAttachments || !message.externalMessageId) {
				console.log("[attachment-extraction] no attachments to process", {
					messageId: args.messageId,
					hasAttachments: message.hasAttachments,
					hasExternalMessageId: Boolean(message.externalMessageId),
				});
				return null;
			}

			let attachments: AttachmentMetadata[] = [];
			try {
				attachments = await listResendAttachments(message.externalMessageId);
				console.log("[attachment-extraction] attachments discovered", {
					messageId: args.messageId,
					attachmentCount: attachments.length,
					processableCount: attachments.filter(
						(attachment, index) =>
							getSkipReason(attachment, index) === undefined,
					).length,
					unsupportedCount: attachments.filter(
						(attachment) => !isSupportedContentType(attachment.contentType),
					).length,
					pdfCount: attachments.filter((attachment) =>
						isSupportedPdfContentType(attachment.contentType),
					).length,
					imageCount: attachments.filter((attachment) =>
						isSupportedImageContentType(attachment.contentType),
					).length,
				});
			} catch (error) {
				console.error("[attachment-extraction] list failed", {
					messageId: args.messageId,
					errorMessage:
						error instanceof Error ? error.message : "attachment_list_failed",
				});
			}

			for (const [index, attachment] of attachments.entries()) {
				await processOneAttachment(ctx, message, attachment, index);
			}
			console.log("[attachment-extraction] process completed", {
				messageId: args.messageId,
				attachmentCount: attachments.length,
			});
			return null;
		} finally {
			if (shouldScheduleExtraction) {
				console.log("[attachment-extraction] scheduling email extraction", {
					messageId: args.messageId,
				});
				await ctx.runMutation(internal.ingestion.scheduleMessageExtraction, {
					messageId: args.messageId,
				});
			}
		}
	},
});
