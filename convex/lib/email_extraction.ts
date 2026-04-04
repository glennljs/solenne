import { type Actionability, normalizeActionability } from "./actionability";

export const EXTRACTION_PROMPT_VERSION = "email-extraction-v6";
export const MAX_EXTRACTION_INPUT_LENGTH = 12_000;

const ITEM_TYPES = [
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"other",
] as const;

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

type ItemType = (typeof ITEM_TYPES)[number];

export type ExtractionMessageInput = {
	subject?: string;
	fromName?: string;
	fromAddress?: string;
	snippet?: string;
	normalizedText?: string;
	normalizedHtml?: string;
	sentAt?: number;
	receivedAt: number;
};

export type CanonicalizedEmailInput = {
	extractionText: string;
};

export type PersistedExtractionCandidate = {
	actionability: Actionability;
	itemType: ItemType;
	title: string;
	summary?: string;
	location?: string;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	confidenceScore?: number;
	requiresReview: boolean;
	evidenceText?: string;
	sourceFingerprint: string;
};

type RawCandidate = {
	actionability: Actionability;
	itemType: ItemType;
	title: string;
	summary?: string;
	location?: string;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	confidenceScore?: number;
	requiresReview: boolean;
	evidenceText?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function asString(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

function asBoolean(value: unknown): boolean | undefined {
	return typeof value === "boolean" ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
	return typeof value === "number" && Number.isFinite(value)
		? value
		: undefined;
}

function cleanInline(value: string | undefined): string | undefined {
	if (!value) return undefined;
	const collapsed = value.replace(/\s+/g, " ").trim();
	return collapsed.length > 0 ? collapsed : undefined;
}

export function stripHtmlToText(value: string): string {
	return value
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<style[\s\S]*?<\/style>/gi, " ")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/p>/gi, "\n")
		.replace(/<[^>]+>/g, " ")
		.replace(/&nbsp;/gi, " ")
		.replace(/&amp;/gi, "&")
		.replace(/\r\n/g, "\n")
		.replace(/\r/g, "\n")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

function isReplyHeader(line: string): boolean {
	const trimmed = line.trim().toLowerCase();
	if (trimmed.length === 0) return false;
	if (/^on .+wrote:$/.test(trimmed)) return true;
	if (FORWARDED_MARKERS.some((marker) => trimmed.includes(marker))) return true;
	return false;
}

function isHeaderLine(line: string): boolean {
	return /^(from|sent|to|subject|cc|bcc|date):\s+/i.test(line.trim());
}

function stripQuotedReplies(value: string): string {
	const lines = value.split("\n");
	const kept: string[] = [];
	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index] ?? "";
		const trimmed = line.trim();
		if (trimmed.startsWith(">")) break;
		if (isReplyHeader(line)) break;
		if (isHeaderLine(line)) {
			const nextLines = lines.slice(index, index + 4);
			const headerCount = nextLines.filter((candidate) =>
				isHeaderLine(candidate),
			).length;
			if (headerCount >= 2) break;
		}
		kept.push(line);
	}
	return kept.join("\n");
}

function stripSignature(value: string): string {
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

function stripBoilerplate(value: string): string {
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

function normalizeBody(value: string): string {
	return value
		.replace(/\r\n/g, "\n")
		.replace(/\r/g, "\n")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

function formatTimestamp(
	label: string,
	timestamp: number | undefined,
): string | undefined {
	if (timestamp === undefined || !Number.isFinite(timestamp)) return undefined;
	return `${label}: ${new Date(timestamp).toISOString()}`;
}

export function canonicalizeMessageForExtraction(
	message: ExtractionMessageInput,
): CanonicalizedEmailInput {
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
	body = stripQuotedReplies(body);
	body = stripSignature(body);
	body = stripBoilerplate(body);
	body = normalizeBody(body);

	const parts = [
		subject ? `Subject: ${subject}` : undefined,
		sender ? `From: ${sender}` : undefined,
		formatTimestamp("Sent", message.sentAt),
		formatTimestamp("Received", message.receivedAt),
		snippet ? `Snippet: ${snippet}` : undefined,
		body ? `Body:\n${body}` : undefined,
	].filter((part): part is string => Boolean(part));

	const extractionText = parts
		.join("\n\n")
		.slice(0, MAX_EXTRACTION_INPUT_LENGTH)
		.trim();
	return { extractionText };
}

function parseTimestamp(value: unknown): number | undefined {
	if (value === null || value === undefined || value === "") return undefined;
	if (typeof value !== "string") return undefined;
	const parsed = Date.parse(value);
	return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeConfidence(value: unknown): number | undefined {
	const number = asNumber(value);
	if (number === undefined) return undefined;
	if (number < 0) return 0;
	if (number > 1) return 1;
	return number;
}

export function isItemType(value: unknown): value is ItemType {
	return (
		typeof value === "string" &&
		(ITEM_TYPES as readonly string[]).includes(value)
	);
}

function getCandidateString(
	candidate: Record<string, unknown>,
	keys: string[],
): string | undefined {
	for (const key of keys) {
		const value = cleanInline(asString(candidate[key]));
		if (value) return value;
	}
	return undefined;
}

function normalizeItemType(value: unknown): ItemType | undefined {
	if (typeof value !== "string") return undefined;
	const normalized = value.trim().toLowerCase();
	if (isItemType(normalized)) return normalized;

	switch (normalized) {
		case "date":
		case "due date":
			return "deadline";
		case "bill":
		case "fee":
		case "invoice":
			return "payment";
		case "rsvp":
		case "permission slip":
		case "registration":
			return "form";
		case "dropoff":
		case "drop-off":
		case "pick-up":
			return "pickup";
		case "supply":
		case "supplies":
		case "item to bring":
			return "bring";
		case "todo":
		case "to-do":
			return "task";
		default:
			return undefined;
	}
}

function inferFallbackItemType(candidate: Record<string, unknown>): ItemType {
	const location = getCandidateString(candidate, ["location"]);
	const title =
		getCandidateString(candidate, ["title", "name", "label", "headline"]) ?? "";
	const summary =
		getCandidateString(candidate, ["summary", "description", "details"]) ?? "";
	const dueAt =
		parseTimestamp(candidate.dueAtIso) ?? parseTimestamp(candidate.dueAt);
	const startAt =
		parseTimestamp(candidate.startAtIso) ?? parseTimestamp(candidate.startAt);

	const haystack = `${title} ${summary} ${location ?? ""}`.toLowerCase();
	if (startAt !== undefined) return "event";
	if (dueAt !== undefined || /\bdue\b|\bdeadline\b|\bby\b/.test(haystack)) {
		return "deadline";
	}
	if (/\bpay\b|\bpayment\b|\bfee\b|\binvoice\b|\bbill\b/.test(haystack)) {
		return "payment";
	}
	if (
		/\bform\b|\bpermission slip\b|\brsvp\b|\bregister\b|\bregistration\b/.test(
			haystack,
		)
	) {
		return "form";
	}
	if (/\bpickup\b|\bpick-up\b|\bdropoff\b|\bdrop-off\b/.test(haystack)) {
		return "pickup";
	}
	if (/\bbring\b|\bpack\b|\bsupplies\b|\bwear\b/.test(haystack)) {
		return "bring";
	}
	if (title.length > 0 || summary.length > 0) return "other";
	return "task";
}

export function parseExtractionResponse(payload: unknown): RawCandidate[] {
	if (!isRecord(payload)) {
		throw new Error("Extraction response must be an object");
	}

	const candidates = payload.candidates;
	if (!Array.isArray(candidates)) {
		throw new Error("Extraction response is missing candidates");
	}

	return candidates.flatMap((candidate, index) => {
		if (!isRecord(candidate)) {
			throw new Error(`Candidate ${index} must be an object`);
		}

		const rawItemType =
			candidate.itemType ??
			candidate.type ??
			candidate.kind ??
			candidate.category;
		const itemType =
			normalizeItemType(rawItemType) ?? inferFallbackItemType(candidate);

		const title = getCandidateString(candidate, [
			"title",
			"name",
			"label",
			"headline",
		]);
		if (!title) return [];

		const normalizedConfidence = normalizeConfidence(candidate.confidenceScore);
		const missingExplicitType = normalizeItemType(rawItemType) === undefined;
		const inferredRequiresReview =
			missingExplicitType ||
			(normalizedConfidence !== undefined && normalizedConfidence < 0.65);
		const requiresReview =
			asBoolean(candidate.requiresReview) ?? inferredRequiresReview;

		return [
			{
				actionability: normalizeActionability(candidate.actionability),
				itemType,
				title,
				summary: getCandidateString(candidate, [
					"summary",
					"description",
					"details",
				]),
				location: getCandidateString(candidate, ["location", "place", "venue"]),
				dueAt:
					parseTimestamp(candidate.dueAtIso) ?? parseTimestamp(candidate.dueAt),
				startAt:
					parseTimestamp(candidate.startAtIso) ??
					parseTimestamp(candidate.startAt),
				endAt:
					parseTimestamp(candidate.endAtIso) ?? parseTimestamp(candidate.endAt),
				allDay: asBoolean(candidate.allDay),
				confidenceScore: normalizedConfidence,
				requiresReview,
				evidenceText: getCandidateString(candidate, [
					"evidenceText",
					"evidence",
					"reason",
				]),
			},
		];
	});
}

export function buildCandidateFingerprint(candidate: RawCandidate): string {
	return [
		candidate.itemType,
		candidate.title.trim().toLowerCase(),
		candidate.summary?.trim().toLowerCase() ?? "",
		candidate.location?.trim().toLowerCase() ?? "",
		candidate.dueAt?.toString() ?? "",
		candidate.startAt?.toString() ?? "",
		candidate.endAt?.toString() ?? "",
		candidate.allDay === true ? "all-day" : "timed",
	]
		.join("|")
		.trim();
}

export function dedupeCandidates(
	candidates: RawCandidate[],
	makeFingerprint: (candidate: RawCandidate) => string,
): PersistedExtractionCandidate[] {
	const deduped = new Map<string, PersistedExtractionCandidate>();
	for (const candidate of candidates) {
		const fingerprint = makeFingerprint(candidate);
		if (!fingerprint) continue;
		if (deduped.has(fingerprint)) continue;
		deduped.set(fingerprint, {
			...candidate,
			sourceFingerprint: fingerprint,
		});
	}
	return Array.from(deduped.values());
}
