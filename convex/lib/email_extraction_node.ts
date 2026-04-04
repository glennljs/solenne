"use node";

import EmailReplyParser from "email-reply-parser";
import {
	type CanonicalizedEmailInput,
	canonicalizeMessageForExtraction,
	type ExtractionMessageInput,
} from "./email_extraction";

const replyParser = new EmailReplyParser();

function normalizeBody(value: string): string {
	return value
		.replace(/\r\n/g, "\n")
		.replace(/\r/g, "\n")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

function stripReplyContent(value: string): string {
	try {
		const visibleText = replyParser.parseReply(value);
		const normalizedVisibleText = normalizeBody(visibleText);
		return normalizedVisibleText.length > 0 ? normalizedVisibleText : value;
	} catch {
		return value;
	}
}

export function canonicalizeMessageForExtractionNode(
	message: ExtractionMessageInput,
): CanonicalizedEmailInput {
	const sourceBody = message.normalizedText ?? message.normalizedHtml ?? "";
	const replyStrippedBody = stripReplyContent(sourceBody);

	if (replyStrippedBody === sourceBody) {
		return canonicalizeMessageForExtraction(message);
	}

	return canonicalizeMessageForExtraction({
		...message,
		normalizedText: replyStrippedBody,
		normalizedHtml: undefined,
	});
}
