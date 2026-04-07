"use node";

import {
	type CanonicalizedEmailInput,
	canonicalizeMessageForExtraction,
	type ExtractionMessageInput,
} from "./email_extraction";

export function canonicalizeMessageForExtractionNode(
	message: ExtractionMessageInput,
): CanonicalizedEmailInput {
	return canonicalizeMessageForExtraction(message);
}
