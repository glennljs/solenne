import type {
	ExtractionMessageInput,
	KidPromptInput,
} from "@solenne/email-extraction-core";

export type EvalEmailMessage = {
	subject?: string | null;
	fromName?: string | null;
	fromAddress?: string | null;
	snippet?: string | null;
	normalizedText?: string | null;
	normalizedHtml?: string | null;
	sentAt?: number | string | null;
	sentAtIso?: string | null;
	receivedAt?: number | string | null;
	receivedAtIso?: string | null;
};

export function buildExtractionText(email: EvalEmailMessage): string;
export function getPromptTemplate(): string;
export function buildPrompt(
	email: EvalEmailMessage,
	options?: {
		promptTemplateOverride?: string | null;
		kids?: readonly KidPromptInput[] | null;
	},
): string;
export function getResponseSchema(options?: { includeKidName?: boolean }): {
	name: string;
	strict: boolean;
	schema: Record<string, unknown>;
};

export type { ExtractionMessageInput, KidPromptInput };
