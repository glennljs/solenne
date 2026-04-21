import type { Doc } from "../_generated/dataModel";

type GmailVerificationMessage = Pick<
	Doc<"messages">,
	"subject" | "snippet" | "normalizedText" | "normalizedHtml" | "fromAddress"
>;

export type GmailForwardingVerification = {
	status: "link" | "code" | "emailOnly";
	confirmationUrl?: string;
	confirmationCode?: string;
	parseFailureReason?: string;
};

const FORWARDING_SIGNAL_PATTERN =
	/\bforward(?:ing)?\b|\badd a forwarding address\b/i;
const CONFIRMATION_SIGNAL_PATTERN =
	/\bconfirm(?:ation)?\b|\bverif(?:y|ication)\b|\bconfirmation code\b|\bverification code\b/i;
const GMAIL_SIGNAL_PATTERN = /\bgmail\b/i;
const GOOGLE_SENDER_DOMAIN_PATTERN =
	/@(google\.com|googlemail\.com|gmail\.com)$/i;
const CONFIRMATION_CODE_PATTERN =
	/(?:confirmation|verification)\s+code(?:\s+is|\s*:)?\s*([A-Z0-9-]{4,12})\b/i;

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
		.replace(/[)>),.;]+$/g, "");
	if (decoded.startsWith("https://mail-settings.google.co/")) {
		return decoded.replace(
			"https://mail-settings.google.co/",
			"https://mail-settings.google.com/",
		);
	}
	return decoded;
}

function isGoogleConfirmationUrl(candidate: string): boolean {
	// Gmail's confirmation links start with /mail/vf-; cancellation links use /mail/uf-.
	// Only the vf- variant should verify forwarding.
	return /mail-settings\.google\.(?:com|co)\/mail\/vf-/i.test(candidate);
}

function extractUrlsFromHtml(html: string): string[] {
	const matches = Array.from(
		html.matchAll(/href\s*=\s*(?:"([^"]+)"|'([^']+)'|([^'">\s]+))/gi),
	);
	return matches
		.map((match) => match[1] ?? match[2] ?? match[3])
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
	const match = text.match(CONFIRMATION_CODE_PATTERN);
	return match?.[1];
}

function isGoogleSender(fromAddress: string | undefined): boolean {
	return typeof fromAddress === "string"
		? GOOGLE_SENDER_DOMAIN_PATTERN.test(fromAddress.trim().toLowerCase())
		: false;
}

export function extractGmailForwardingVerification(
	message: GmailVerificationMessage,
): GmailForwardingVerification | null {
	const segments = normalizeTextSegments(message);
	if (segments.length === 0) return null;

	const combinedText = segments.join("\n");
	const subject = message.subject ?? "";
	const bodySignals =
		FORWARDING_SIGNAL_PATTERN.test(combinedText) &&
		(CONFIRMATION_SIGNAL_PATTERN.test(combinedText) ||
			GMAIL_SIGNAL_PATTERN.test(combinedText));
	const subjectSignals =
		FORWARDING_SIGNAL_PATTERN.test(subject) &&
		(CONFIRMATION_SIGNAL_PATTERN.test(subject) ||
			GMAIL_SIGNAL_PATTERN.test(subject));
	const googleSender = isGoogleSender(message.fromAddress);
	const confirmationUrl = extractConfirmationUrl(message);
	if (confirmationUrl) {
		return { status: "link", confirmationUrl };
	}

	const confirmationCode = extractConfirmationCode(combinedText);
	const isLikelyVerificationEmail =
		(googleSender && (subjectSignals || bodySignals)) ||
		(confirmationCode !== undefined &&
			GMAIL_SIGNAL_PATTERN.test(combinedText) &&
			(subjectSignals || bodySignals));

	if (!isLikelyVerificationEmail) {
		return null;
	}

	if (confirmationCode) {
		return {
			status: "code",
			confirmationCode,
		};
	}

	return {
		status: "emailOnly",
		parseFailureReason: "missing_confirmation_artifact",
	};
}
