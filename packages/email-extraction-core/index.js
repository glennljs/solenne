import EmailReplyParser from "email-reply-parser";

export const EXTRACTION_PROMPT_VERSION = "email-extraction-v7";
export const MAX_EXTRACTION_INPUT_LENGTH = 12_000;
export const ACTIONABILITY_VALUES = Object.freeze(["action", "fyi"]);
export const ITEM_TYPES = Object.freeze([
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"other",
]);
export const EXTRACTION_PROMPT_INPUT_PLACEHOLDER = "{{EMAIL_INPUT}}";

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

function isRecord(value) {
	return typeof value === "object" && value !== null;
}

function asString(value) {
	return typeof value === "string" ? value : undefined;
}

function asBoolean(value) {
	return typeof value === "boolean" ? value : undefined;
}

function asNumber(value) {
	return typeof value === "number" && Number.isFinite(value)
		? value
		: undefined;
}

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

export function stripHtmlToText(value) {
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

function stripQuotedReplies(value) {
	const lines = value.split("\n");
	const kept = [];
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

export function normalizeActionability(value) {
	return ACTIONABILITY_VALUES.includes(value) ? value : "action";
}

export function isItemType(value) {
	return typeof value === "string" && ITEM_TYPES.includes(value);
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

	const parts = [
		subject ? `Subject: ${subject}` : undefined,
		sender ? `From: ${sender}` : undefined,
		formatTimestamp("Sent", message.sentAt),
		formatTimestamp("Received", message.receivedAt),
		snippet ? `Snippet: ${snippet}` : undefined,
		body ? `Body:\n${body}` : undefined,
	].filter(Boolean);

	return parts
		.join("\n\n")
		.slice(0, MAX_EXTRACTION_INPUT_LENGTH)
		.trim();
}

export const DEFAULT_EXTRACTION_PROMPT_INSTRUCTIONS = [
		"You extract household coordination candidates from inbound emails.",
		"Return JSON only.",
		'Always return an object with a top-level "candidates" array.',
		"Work in 5 steps.",
		'Step 1: Decide whether the email is actionable. If it does not contain a concrete household action, obligation, or schedule change, return {"candidates":[]}.',
		"Step 2: Identify only concrete household commitments the family may need to do, remember, pay, sign, reply to, attend, pick up, drop off, or prepare for.",
		"Step 3: Classify each candidate into the correct itemType.",
		"Step 4: Fill only grounded fields. Use null when the email does not support a field.",
		"Step 5: Before returning, remove speculative, duplicate, or context-only candidates.",
		'If the email is purely informational, marketing, spam, a generic newsletter, a receipt, a product update, a social prompt, or an FYI with no concrete household action or schedule change, return {"candidates":[]}.',
		"Return every meaningful item a household may need to review, track, or act on.",
		"Do not create candidates from reminders, background details, explanatory notes, arrival advice, seating notes, doors-open notes, venue flow, or other context unless that sentence itself creates a separate household obligation.",
		'Do not create candidates like "watch for an update", "check for the final timing note", "follow up later", or "review this email" unless the email explicitly instructs the household to do that exact action.',
		"Create standalone candidates only. Do not attempt change detection, threading, or supersession.",
		"Represent one independently trackable household commitment per candidate.",
		"Fold dependent prep or logistics into the parent candidate summary when they do not have their own lifecycle.",
		"Dependent prep or logistics include bring or wear notes, hydration reminders, arrival guidance, generic packing notes, and venue-flow notes for the same event.",
		"Create separate candidates only when the sub-item has its own trackable status, timing, or completion state, such as a form, payment, RSVP or reply task, pickup or drop-off instruction, or a due-dated obligation.",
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
		"Use bring only when the packing or supply instruction needs separate tracking or when no single parent event can clearly absorb it.",
		"When the email is messy, abbreviated, or ungrammatical, rewrite titles and summaries into natural language that preserves the original meaning and operational detail.",
		"Use concise canonical titles that preserve the real obligation and the most useful identifying detail. Avoid speculative rewrites.",
		"Summary should be a short grounded restatement of the obligation. Use it to carry dependent prep or logistics that belong to the same candidate. It may be null if the title already captures the obligation and there is no important grounded detail to add.",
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
		'Event with prep note -> {"candidates":[{"actionability":"action","itemType":"event","title":"Tennis practice","summary":"Practice on Wednesday, 9 April at 4:00 PM. Bring sufficient water and wear sports attire.","location":null,"dueAtIso":null,"startAtIso":"2026-04-09T16:00:00+08:00","endAtIso":null,"allDay":false,"confidenceScore":0.93,"requiresReview":false,"evidenceText":"tennis practice scheduled on 9th April at 4pm"}]}',
		'Form with due date -> {"candidates":[{"actionability":"action","itemType":"form","title":"Return signed permission slip","summary":"Permission slip due Friday, 12 April","location":null,"dueAtIso":"2026-04-12T23:59:00.000Z","startAtIso":null,"endAtIso":null,"allDay":false,"confidenceScore":0.91,"requiresReview":false,"evidenceText":"Please return the signed permission slip by Friday, 12 April"}]}',
		'Conflicting event timing -> {"candidates":[{"actionability":"action","itemType":"event","title":"Spring choir concert","summary":"Concert on Thursday, April 18 at 6:00 PM","location":null,"dueAtIso":null,"startAtIso":"2026-04-18T18:00:00.000Z","endAtIso":null,"allDay":false,"confidenceScore":0.78,"requiresReview":true,"evidenceText":"The spring choir concert will be on Thursday, April 18 at 6:00 PM"}]}',
		'Bad-English event with prep list -> {"candidates":[{"actionability":"action","itemType":"event","title":"Soccer game at east field","summary":"Game is tomorrow morning at east field. Bring shin guards, water bottle, and blue jersey.","location":"east field","dueAtIso":null,"startAtIso":"2026-04-02T08:15:00+08:00","endAtIso":null,"allDay":false,"confidenceScore":0.89,"requiresReview":false,"evidenceText":"game tmrw at east field 8:15am"}]}',
		'Reply-chain pickup update -> {"candidates":[{"actionability":"action","itemType":"pickup","title":"Pick up children at the side gate at 4:15 PM","summary":"Latest pickup instruction changes the location and time","location":"side gate","dueAtIso":null,"startAtIso":"2026-04-01T16:15:00+08:00","endAtIso":null,"allDay":false,"confidenceScore":0.91,"requiresReview":true,"evidenceText":"Please come to the side gate at 4:15 PM today."}]}',
		'Reply request with due date -> {"candidates":[{"actionability":"action","itemType":"task","title":"Reply if your child can attend orientation","summary":"Reply by Monday to confirm attendance","location":null,"dueAtIso":"2026-04-07T23:59:00.000Z","startAtIso":null,"endAtIso":null,"allDay":false,"confidenceScore":0.86,"requiresReview":false,"evidenceText":"Please reply by Monday if your child can attend orientation"}]}',
		'Ambiguous pickup shift -> {"candidates":[{"actionability":"action","itemType":"pickup","title":"Possible earlier pickup window","summary":"Pickup timing may move earlier, but the final time is not yet confirmed","location":null,"dueAtIso":null,"startAtIso":null,"endAtIso":null,"allDay":null,"confidenceScore":0.61,"requiresReview":true,"evidenceText":"We may need to shift the pickup window a little earlier"}]}',
		'Subject/snippet-only payment -> {"candidates":[{"actionability":"action","itemType":"payment","title":"Invoice due Monday","summary":"Invoice #4821 is due Monday","location":null,"dueAtIso":"2026-04-20T23:59:00.000Z","startAtIso":null,"endAtIso":null,"allDay":false,"confidenceScore":0.73,"requiresReview":true,"evidenceText":"Invoice #4821 is due Monday"}]}',
		"Example output for a single email with multiple facts:",
		'{"candidates":[{"actionability":"action","itemType":"event","title":"Year 4 science field trip","summary":"Field trip to Botanic Gardens. Pack a sun hat and water bottle.","location":"Botanic Gardens","dueAtIso":null,"startAtIso":"2026-04-16T09:00:00Z","endAtIso":null,"allDay":false,"confidenceScore":0.84,"requiresReview":true,"evidenceText":"Field trip to Botanic Gardens on Tuesday, April 16"},{"actionability":"action","itemType":"form","title":"Return signed field trip permission slip","summary":"Permission slip required for the Year 4 science field trip","location":null,"dueAtIso":"2026-04-12T23:59:00Z","startAtIso":null,"endAtIso":null,"allDay":false,"confidenceScore":0.78,"requiresReview":true,"evidenceText":"Permission slip due Friday, April 12"}]}',
].join("\n");

export function getDefaultExtractionPromptTemplate() {
	return `${DEFAULT_EXTRACTION_PROMPT_INSTRUCTIONS}\n\nEmail:\n${EXTRACTION_PROMPT_INPUT_PLACEHOLDER}`;
}

export function buildExtractionPrompt(
	extractionText,
	{ promptTemplateOverride } = {},
) {
	const promptTemplate =
		typeof promptTemplateOverride === "string" &&
		promptTemplateOverride.trim().length > 0
			? promptTemplateOverride
			: getDefaultExtractionPromptTemplate();

	if (promptTemplate.includes(EXTRACTION_PROMPT_INPUT_PLACEHOLDER)) {
		return promptTemplate.replaceAll(
			EXTRACTION_PROMPT_INPUT_PLACEHOLDER,
			extractionText,
		);
	}

	return `${promptTemplate.trim()}\n\nEmail:\n${extractionText}`;
}

export function getExtractionResponseSchema() {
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
								enum: ACTIONABILITY_VALUES,
							},
							itemType: {
								type: "string",
								enum: ITEM_TYPES,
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

function parseTimestamp(value) {
	if (value === null || value === undefined || value === "") return undefined;
	if (typeof value !== "string") return undefined;
	const parsed = Date.parse(value);
	return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeConfidence(value) {
	const number = asNumber(value);
	if (number === undefined) return undefined;
	if (number < 0) return 0;
	if (number > 1) return 1;
	return number;
}

function getCandidateString(candidate, keys) {
	for (const key of keys) {
		const value = cleanInline(asString(candidate[key]));
		if (value) return value;
	}
	return undefined;
}

function normalizeItemType(value) {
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

function inferFallbackItemType(candidate) {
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

export function parseExtractionResponse(payload) {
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

export function buildCandidateFingerprint(candidate) {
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

const PREP_DETAIL_PATTERN =
	/\b(bring|pack|wear|carry|water|attire|uniform|closed-toe shoes|hat|lunch|snacks?|bottle|bag|dry clothes|sheet music|costume bag|charger|badge|laptop stand|shin guards?|cleats?|towel|mask|jersey|goggles?|swimwear)\b/i;

function hasIndependentTracking(candidate) {
	return (
		candidate.dueAt !== undefined ||
		candidate.startAt !== undefined ||
		candidate.endAt !== undefined ||
		candidate.location !== undefined
	);
}

function toSentence(value) {
	const text = cleanInline(value);
	if (!text) return undefined;
	const capitalized = `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
	return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function appendSummary(summary, addition) {
	const sentence = toSentence(addition);
	if (!sentence) return summary;
	const base = toSentence(summary);
	return base ? `${base} ${sentence}` : sentence;
}

function isMergeablePrepCandidate(candidate) {
	if (candidate.itemType !== "bring") return false;
	if (hasIndependentTracking(candidate)) return false;
	const haystack = [
		candidate.title,
		candidate.summary,
		candidate.evidenceText,
	]
		.filter(Boolean)
		.join(" ");
	return PREP_DETAIL_PATTERN.test(haystack);
}

export function mergeDependentPrepCandidates(candidates) {
	const eventCandidates = candidates.filter((candidate) => candidate.itemType === "event");
	if (eventCandidates.length !== 1) return candidates;

	const [eventCandidate] = eventCandidates;
	let mergedEvent = eventCandidate;
	let didMerge = false;

	for (const candidate of candidates) {
		if (!isMergeablePrepCandidate(candidate)) continue;
		didMerge = true;
		mergedEvent = {
			...mergedEvent,
			actionability:
				mergedEvent.actionability === "action" ||
				candidate.actionability === "action"
					? "action"
					: "fyi",
			summary: appendSummary(mergedEvent.summary, candidate.title),
			requiresReview: mergedEvent.requiresReview || candidate.requiresReview,
		};
	}

	if (!didMerge) return candidates;

	return candidates.flatMap((candidate) => {
		if (candidate === eventCandidate) return [mergedEvent];
		if (isMergeablePrepCandidate(candidate)) return [];
		return [candidate];
	});
}

export function dedupeCandidates(candidates, makeFingerprint = buildCandidateFingerprint) {
	const deduped = new Map();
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
