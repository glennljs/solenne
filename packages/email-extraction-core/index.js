import EmailReplyParser from "email-reply-parser";
import { MAX_EXTRACTION_INPUT_LENGTH, stripHtmlToText } from "./shared.js";

export {
	ACTIONABILITY_VALUES,
	DEFAULT_EXTRACTION_PROMPT_INSTRUCTIONS,
	DEFAULT_INSTRUCTION_PROMPT_INSTRUCTIONS,
	DATE_FORMAT_PREFERENCE_VALUES,
	EXTRACTION_PROMPT_INPUT_PLACEHOLDER,
	EXTRACTION_PROMPT_VERSION,
	INSTRUCTION_PROMPT_INPUT_PLACEHOLDER,
	INSTRUCTION_PROMPT_VERSION,
	ITEM_TYPES,
	KID_CONTEXT_PLACEHOLDER,
	MAX_EXTRACTION_INPUT_LENGTH,
	NO_CANDIDATE_REASON_VALUES,
	buildCandidateFingerprint,
	buildExtractionKidContext,
	buildExtractionPrompt,
	buildInstructionExtractionPrompt,
	buildInstructionKidContext,
	dedupeCandidates,
	getDefaultExtractionPromptTemplate,
	getDefaultInstructionPromptTemplate,
	getExtractionResponseSchema,
	getInstructionResponseSchema,
	isItemType,
	isNoCandidateReason,
	mergeDependentPrepCandidates,
	normalizeActionability,
	parseNoCandidateReason,
	parseExtractionResponse,
	parseInstructionResponse,
	resolveCandidateTiming,
	resolveParsedExtractionCandidates,
	resolveRescheduledTiming,
	resolveTimingRange,
	stripHtmlToText,
} from "./shared.js";

const SIGNATURE_MARKERS = [
	"--",
	"sent from my iphone",
	"sent from my ipad",
	"sent from my android",
	"get outlook for ios",
	"get outlook for android",
];

const FORWARDED_MARKERS = [
	"begin forwarded message:",
	"forwarded message",
	"original message",
];

const replyParser = new EmailReplyParser();

function cleanInline(value) {
	if (!value) return undefined;
	const collapsed = value.replace(/\s+/g, " ").trim();
	return collapsed.length > 0 ? collapsed : undefined;
}

function normalizeBody(value) {
	return value
		.replace(/\r\n/g, "\n")
		.replace(/\r/g, "\n")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

function stripReplyContent(value) {
	const lower = value.toLowerCase();
	if (FORWARDED_MARKERS.some((marker) => lower.includes(marker))) {
		return value;
	}
	try {
		const visibleText = replyParser.parseReply(value);
		const normalizedVisibleText = normalizeBody(visibleText);
		return normalizedVisibleText.length > 0 ? normalizedVisibleText : value;
	} catch {
		return value;
	}
}

function isReplyHeader(line) {
	const trimmed = line.trim().toLowerCase();
	if (trimmed.length === 0) return false;
	if (/^on .+wrote:$/.test(trimmed)) return true;
	return false;
}

function isHeaderLine(line) {
	return /^(from|sent|to|subject|cc|bcc|date):\s+/i.test(line.trim());
}

function isForwardedMarkerLine(line) {
	const normalized = line.trim().toLowerCase();
	return FORWARDED_MARKERS.some((marker) => normalized.includes(marker));
}

function stripQuotedReplies(value) {
	const lines = value.split("\n");
	const kept = [];
	let sawForwardedMarker = false;
	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index] ?? "";
		const trimmed = line.trim();
		if (isForwardedMarkerLine(line)) {
			sawForwardedMarker = true;
		}
		if (trimmed.startsWith(">")) break;
		if (isReplyHeader(line)) break;
		if (isHeaderLine(line)) {
			const nextLines = lines.slice(index, index + 4);
			const headerCount = nextLines.filter((candidate) =>
				isHeaderLine(candidate),
			).length;
			if (headerCount >= 2) {
				if (sawForwardedMarker) {
					while (index < lines.length && isHeaderLine(lines[index] ?? "")) {
						index += 1;
					}
					if ((lines[index] ?? "").trim().length > 0) {
						index -= 1;
					}
					continue;
				}
				break;
			}
		}
		kept.push(line);
	}
	return kept.join("\n");
}

function stripSignature(value) {
	const lines = value.split("\n");
	for (let index = 0; index < lines.length; index += 1) {
		const normalized = lines[index]?.trim().toLowerCase() ?? "";
		if (SIGNATURE_MARKERS.includes(normalized)) {
			return lines.slice(0, index).join("\n");
		}
	}

	const tailStart = Math.max(0, lines.length - 6);
	for (let index = tailStart; index < lines.length; index += 1) {
		const normalized = lines[index]?.trim().toLowerCase() ?? "";
		if (
			normalized === "thanks," ||
			normalized === "thanks" ||
			normalized === "thank you," ||
			normalized === "thank you" ||
			normalized === "best," ||
			normalized === "best regards,"
		) {
			return lines.slice(0, index).join("\n");
		}
	}

	return value;
}

function stripBoilerplate(value) {
	const markers = [
		"this email and any attachments",
		"confidentiality notice",
		"please consider the environment before printing",
		"unsubscribe",
	];
	const lower = value.toLowerCase();
	let cutoff = value.length;
	for (const marker of markers) {
		const index = lower.indexOf(marker);
		if (index >= 0 && index < cutoff) cutoff = index;
	}
	return value.slice(0, cutoff);
}

function formatTimestamp(label, timestamp) {
	if (timestamp === undefined || timestamp === null || !Number.isFinite(timestamp)) {
		return undefined;
	}
	return `${label}: ${new Date(timestamp).toISOString()}`;
}

function formatAttachmentTextBlock(block) {
	const filename = cleanInline(block?.filename);
	const contentType = cleanInline(block?.contentType);
	const extractedText = cleanInline(block?.extractedText);
	const summary = cleanInline(block?.summary);
	if (!extractedText && !summary) return undefined;

	return [
		`Image attachment: ${filename ?? "unnamed image"}`,
		contentType ? `Content type: ${contentType}` : undefined,
		extractedText ? `Visible text:\n${extractedText}` : undefined,
		summary ? `Image summary:\n${summary}` : undefined,
	]
		.filter(Boolean)
		.join("\n");
}

export function buildExtractionText(message) {
	const sender = cleanInline(
		[message.fromName, message.fromAddress].filter(Boolean).join(" ").trim(),
	);
	const subject = cleanInline(message.subject);
	const snippet = cleanInline(message.snippet);
	const sourceBody = cleanInline(message.normalizedText)
		? (message.normalizedText ?? "")
		: message.normalizedHtml
			? stripHtmlToText(message.normalizedHtml)
			: "";

	let body = normalizeBody(sourceBody);
	body = stripReplyContent(body);
	body = normalizeBody(body);
	body = stripQuotedReplies(body);
	body = stripSignature(body);
	body = stripBoilerplate(body);
	body = normalizeBody(body);

	const attachmentText = Array.isArray(message.attachmentTextBlocks)
		? message.attachmentTextBlocks
				.map(formatAttachmentTextBlock)
				.filter(Boolean)
				.join("\n\n")
		: "";

	const parts = [
		subject ? `Subject: ${subject}` : undefined,
		sender ? `From: ${sender}` : undefined,
		formatTimestamp("Sent", message.sentAt),
		formatTimestamp("Received", message.receivedAt),
		snippet ? `Snippet: ${snippet}` : undefined,
	body ? `Body:\n${body}` : undefined,
		attachmentText ? `Image attachments:\n${attachmentText}` : undefined,
	].filter(Boolean);

	return parts.join("\n\n").slice(0, MAX_EXTRACTION_INPUT_LENGTH).trim();
}
