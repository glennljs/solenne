import {
	buildExtractionPrompt,
	buildExtractionText as buildSharedExtractionText,
	getDefaultExtractionPromptTemplate,
	getExtractionResponseSchema,
} from "@solenne/email-extraction-core";

function parseTimestamp(value) {
	if (value === null || value === undefined || value === "") return undefined;
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value !== "string") return undefined;
	const parsed = Date.parse(value);
	return Number.isFinite(parsed) ? parsed : undefined;
}

function toSharedMessage(email) {
	const receivedAt = parseTimestamp(email.receivedAtIso ?? email.receivedAt);
	if (receivedAt === undefined) {
		throw new Error("Email eval message is missing a valid received timestamp");
	}
	return {
		subject: email.subject ?? undefined,
		fromName: email.fromName ?? undefined,
		fromAddress: email.fromAddress ?? undefined,
		snippet: email.snippet ?? undefined,
		normalizedText: email.normalizedText ?? undefined,
		normalizedHtml: email.normalizedHtml ?? undefined,
		sentAt: parseTimestamp(email.sentAtIso ?? email.sentAt),
		receivedAt,
	};
}

export function buildExtractionText(email) {
	return buildSharedExtractionText(toSharedMessage(email));
}

export function getPromptTemplate() {
	return getDefaultExtractionPromptTemplate();
}

export function buildPrompt(email, options = {}) {
	return buildExtractionPrompt(buildExtractionText(email), {
		promptTemplateOverride: options.promptTemplateOverride,
		kids: options.kids,
	});
}

export function getResponseSchema(options = {}) {
	return getExtractionResponseSchema({
		includeKidName: options.includeKidName === true,
	});
}
