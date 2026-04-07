"use node";

import {
	buildExtractionText,
	type ExtractionMessageInput,
} from "@solenne/email-extraction-core";
import type { CanonicalizedEmailInput } from "./email_extraction";

export function canonicalizeMessageForExtractionNode(
	message: ExtractionMessageInput,
): CanonicalizedEmailInput {
	return { extractionText: buildExtractionText(message) };
}
