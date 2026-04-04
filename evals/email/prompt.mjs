import EmailReplyParser from "email-reply-parser";
import {
	normalizeInline,
	normalizeMultiline,
	normalizeTimestamp,
} from "./schema.mjs";

const replyParser = new EmailReplyParser();

function stripHtmlToText(value) {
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
	try {
		const visibleText = replyParser.parseReply(value);
		return normalizeMultiline(visibleText) ?? value;
	} catch {
		return value;
	}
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

export function buildExtractionText(email) {
	const subject = normalizeInline(email.subject);
	const sender = normalizeInline(
		[email.fromName, email.fromAddress].filter(Boolean).join(" "),
	);
	const snippet = normalizeInline(email.snippet);
	const sentAtIso = normalizeTimestamp(email.sentAtIso);
	const receivedAtIso = normalizeTimestamp(email.receivedAtIso);
	const sourceBody = normalizeMultiline(email.normalizedText)
		? email.normalizedText
		: normalizeMultiline(email.normalizedHtml)
			? stripHtmlToText(email.normalizedHtml)
			: "";

	let body = normalizeMultiline(sourceBody) ?? "";
	body = stripReplyContent(body);
	body = stripBoilerplate(body);
	body = normalizeMultiline(body) ?? "";

	const parts = [
		subject ? `Subject: ${subject}` : null,
		sender ? `From: ${sender}` : null,
		sentAtIso ? `Sent: ${sentAtIso}` : null,
		receivedAtIso ? `Received: ${receivedAtIso}` : null,
		snippet ? `Snippet: ${snippet}` : null,
		body ? `Body:\n${body}` : null,
	].filter(Boolean);

	return parts.join("\n\n").trim();
}

export function buildPrompt(email) {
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
		"If the email is purely informational, marketing, spam, a generic newsletter, a receipt, a product update, a social prompt, or an FYI with no concrete household action or schedule change, return {\"candidates\":[]}.",
		"Do not create candidates from reminders, background details, explanatory notes, arrival advice, seating notes, doors-open notes, venue flow, or other context unless that sentence itself creates a separate household obligation.",
		'Do not create candidates like "watch for an update", "check for the final timing note", "follow up later", or "review this email" unless the email explicitly instructs the household to do that exact action.',
		"Use standalone candidates only. Do not merge separate obligations into one candidate.",
		"Use these exact keys in each candidate: actionability, itemType, title, summary, location, dueAtIso, startAtIso, endAtIso, allDay, confidenceScore, requiresReview, evidenceText.",
		'Use actionability="action" for concrete obligations or schedule changes the household is expected to act on.',
		'Use actionability="fyi" only for semantically relevant but optional items you still choose to surface.',
		"Use itemType values only from: task, event, deadline, payment, form, pickup, bring, other.",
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
		"Use ISO-8601 timestamps only when the email provides enough evidence to infer them confidently. Otherwise use null.",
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
		"",
		"Email:",
		buildExtractionText(email),
	].join("\n");
}

export function getResponseSchema() {
	return {
		name: "email_eval_extraction_response",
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
