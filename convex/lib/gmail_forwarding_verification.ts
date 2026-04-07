import type { Doc } from "../_generated/dataModel";

type GmailVerificationMessage = Pick<
	Doc<"messages">,
	"subject" | "snippet" | "normalizedText" | "normalizedHtml" | "fromAddress"
>;

export type GmailForwardingVerification = {
	confirmationCode?: string;
	confirmationUrl?: string;
};

const GMAIL_FORWARDING_SUBJECT_PATTERN =
	/\bgmail\b.*\bforward(?:ing)?\b.*\b(confirm|verif)/i;
const GMAIL_FORWARDING_BODY_PATTERNS = [
	/\bconfirm(?:ation)?\b.*\bforward(?:ing)?\b/i,
	/\bforward(?:ing)?\b.*\bconfirm(?:ation|verify|verification)\b/i,
	/\badd a forwarding address\b/i,
];
const CONFIRMATION_CODE_PATTERNS = [
	/(?:confirmation|verification)\s+code(?:\s+is|:)?\s*([A-Z0-9-]{4,16})/i,
	/\benter\s+the\s+(?:confirmation|verification)\s+code\s+([A-Z0-9-]{4,16})/i,
];

function normalizeTextSegments(message: GmailVerificationMessage): string[] {
	return [
		message.subject,
		message.snippet,
		message.normalizedText,
		message.normalizedHtml,
	]
		.filter(
			(value): value is string => typeof value === "string" && value.length > 0,
		)
		.map((value) => value.replace(/\s+/g, " ").trim());
}

function decodeHtmlEntities(value: string): string {
	return value
		.replaceAll("&amp;", "&")
		.replaceAll("&quot;", '"')
		.replaceAll("&#39;", "'")
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">");
}

function sanitizeUrl(value: string): string {
	const decoded = decodeHtmlEntities(value)
		.trim()
		.replace(/[),.;]+$/g, "");
	if (decoded.startsWith("https://mail-settings.google.co/")) {
		return decoded.replace(
			"https://mail-settings.google.co/",
			"https://mail-settings.google.com/",
		);
	}
	return decoded;
}

function isGoogleConfirmationUrl(candidate: string): boolean {
	return (
		/mail-settings\.google\.(?:com|co)\b/i.test(candidate) ||
		/mail\.google\.com\b/i.test(candidate)
	);
}

function extractUrlsFromHtml(html: string): string[] {
	const matches = Array.from(html.matchAll(/href\s*=\s*["']([^"']+)["']/gi));
	return matches
		.map((match) => match[1])
		.filter((value): value is string => typeof value === "string")
		.map(sanitizeUrl)
		.filter(
			(value) => value.startsWith("http://") || value.startsWith("https://"),
		);
}

function extractUrlsFromText(text: string): string[] {
	return (text.match(/https?:\/\/[^\s<>"')]+/gi) ?? []).map(sanitizeUrl);
}

function extractConfirmationUrl(
	message: GmailVerificationMessage,
): string | undefined {
	const htmlCandidates = message.normalizedHtml
		? extractUrlsFromHtml(message.normalizedHtml)
		: [];
	const textCandidates =
		normalizeTextSegments(message).flatMap(extractUrlsFromText);
	return [...htmlCandidates, ...textCandidates].find(isGoogleConfirmationUrl);
}

function extractConfirmationCode(text: string): string | undefined {
	for (const pattern of CONFIRMATION_CODE_PATTERNS) {
		const match = text.match(pattern);
		if (match?.[1]) {
			return match[1];
		}
	}

	const numericMatch = text.match(/\b(\d{6,12})\b/);
	return numericMatch?.[1];
}

export function extractGmailForwardingVerification(
	message: GmailVerificationMessage,
): GmailForwardingVerification | null {
	const segments = normalizeTextSegments(message);
	if (segments.length === 0) return null;

	const combinedText = segments.join("\n");
	const subject = message.subject ?? "";
	const bodySignals = GMAIL_FORWARDING_BODY_PATTERNS.some((pattern) =>
		pattern.test(combinedText),
	);
	const subjectSignals = GMAIL_FORWARDING_SUBJECT_PATTERN.test(subject);

	if (!subjectSignals && !bodySignals) {
		return null;
	}

	const confirmationUrl = extractConfirmationUrl(message);
	const confirmationCode = extractConfirmationCode(combinedText);

	if (!confirmationUrl && !confirmationCode) {
		return null;
	}

	return {
		confirmationCode,
		confirmationUrl,
	};
}
