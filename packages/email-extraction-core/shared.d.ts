export const EXTRACTION_PROMPT_VERSION: string;
export const INSTRUCTION_PROMPT_VERSION: string;
export const MAX_EXTRACTION_INPUT_LENGTH: number;
export const DATE_FORMAT_PREFERENCE_VALUES: readonly ["month_day", "day_month"];
export const ACTIONABILITY_VALUES: readonly ["action", "fyi"];
export const ITEM_TYPES: readonly [
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"other",
];
export const NO_CANDIDATE_REASON_VALUES: readonly [
	"no_relevance_found",
	"no_actionable_items_found",
	"insufficient_content",
	"unclear_or_ambiguous",
	"other",
];
export const EXTRACTION_PROMPT_INPUT_PLACEHOLDER: string;
export const KID_CONTEXT_PLACEHOLDER: string;
export const INSTRUCTION_PROMPT_INPUT_PLACEHOLDER: string;
export const DEFAULT_EXTRACTION_PROMPT_INSTRUCTIONS: string;
export const DEFAULT_INSTRUCTION_PROMPT_INSTRUCTIONS: string;

export type Actionability = (typeof ACTIONABILITY_VALUES)[number];
export type ItemType = (typeof ITEM_TYPES)[number];
export type NoCandidateReason = (typeof NO_CANDIDATE_REASON_VALUES)[number];
export type DateFormatPreference =
	(typeof DATE_FORMAT_PREFERENCE_VALUES)[number];

export type KidPromptInput = {
	name: string;
	aliases?: readonly string[] | null;
};

export type ExtractionMessageInput = {
	subject?: string | null;
	fromName?: string | null;
	fromAddress?: string | null;
	snippet?: string | null;
	normalizedText?: string | null;
	normalizedHtml?: string | null;
	attachmentTextBlocks?: Array<{
		filename?: string | null;
		contentType?: string | null;
		extractedText?: string | null;
		summary?: string | null;
	}> | null;
	sentAt?: number | null;
	receivedAt: number;
};

export type ParsedExtractionCandidate = {
	actionability: Actionability;
	itemType: ItemType;
	title: string;
	summary?: string;
	location?: string;
	dueText?: string;
	startText?: string;
	endText?: string;
	allDayHint?: boolean;
	confidenceScore?: number;
	requiresReview: boolean;
	evidenceText?: string;
	kidName?: string;
	recurrenceText?: string;
};

export type ResolvedExtractionCandidate = ParsedExtractionCandidate & {
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
};

export type PersistedExtractionCandidate = ParsedExtractionCandidate & {
	sourceFingerprint: string;
};

export type MergeDependentPrepCandidatesOptions = {
	includeTaskPrep?: boolean;
};

export type ExistingExtractionCandidateInput = {
	itemType?: string | null;
	title?: string | null;
	summary?: string | null;
	location?: string | null;
	dueAt?: string | null;
	startAt?: string | null;
	endAt?: string | null;
	allDay?: boolean | null;
	evidenceText?: string | null;
	status?: string | null;
};

export function stripHtmlToText(value: string): string;
export function normalizeActionability(value: unknown): Actionability;
export function isItemType(value: unknown): value is ItemType;
export function isNoCandidateReason(
	value: unknown,
): value is NoCandidateReason;
export function getDefaultExtractionPromptTemplate(): string;
export function buildExtractionKidContext(
	kids?: readonly KidPromptInput[] | null,
): string;
export function buildInstructionKidContext(
	kids?: readonly KidPromptInput[] | null,
): string;
export function buildExtractionPrompt(
	extractionText: string,
	options?: {
		promptTemplateOverride?: string | null;
		kids?: readonly KidPromptInput[] | null;
		focusHint?: string | null;
		existingCandidates?: readonly ExistingExtractionCandidateInput[] | null;
	},
): string;
export function getDefaultInstructionPromptTemplate(): string;
export function buildInstructionExtractionPrompt(
	instructionText: string,
	options?: {
		promptTemplateOverride?: string | null;
		nowIso?: string | null;
		timezone?: string | null;
		dateFormatPreference?: DateFormatPreference | null;
		kids?: readonly KidPromptInput[] | null;
	},
): string;
export function getExtractionResponseSchema(options?: {
	includeKidName?: boolean;
}): {
	name: string;
	strict: boolean;
	schema: Record<string, unknown>;
};
export function getInstructionResponseSchema(options?: {
	includeKidName?: boolean;
}): {
	name: string;
	strict: boolean;
	schema: Record<string, unknown>;
};
export function parseExtractionResponse(
	payload: unknown,
): ParsedExtractionCandidate[];
export function parseInstructionResponse(payload: unknown): {
	drafts: ParsedExtractionCandidate[];
	needsClarification: string | null;
};
export function parseNoCandidateReason(
	payload: unknown,
): NoCandidateReason | undefined;
export function resolveCandidateTiming(input: {
	itemType: ItemType;
	dueText?: string;
	startText?: string;
	endText?: string;
	allDayHint?: boolean;
	sentAt?: number | null;
	receivedAt: number;
	timezone?: string | null;
	dateFormatPreference?: DateFormatPreference | null;
	/**
	 * Trust explicit relative weekdays ("next monday", "this friday") and resolve
	 * them to concrete dates instead of flagging for review. Enable for direct
	 * user instructions (Quick Create / Ask); leave off for passive email
	 * extraction, where a sender's relative day can drift before it's read.
	 */
	trustRelativeDates?: boolean;
}): {
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	requiresReviewOverride?: boolean;
};
export function resolveRescheduledTiming(input: {
	itemType: ItemType;
	text: string;
	currentDueAt?: number;
	currentStartAt?: number;
	currentEndAt?: number;
	currentAllDay?: boolean;
	anchorMs: number;
	timezone?: string | null;
	dateFormatPreference?: DateFormatPreference | null;
}):
	| {
			dueAt: number;
			allDay: boolean;
			preservedTime: boolean;
	  }
	| {
			startAt: number;
			endAt: number | null;
			allDay: boolean;
			preservedTime: boolean;
	  }
	| {
			requiresReviewOverride: true;
	  };
/**
 * Resolve a natural-language date-range phrase ("next week", "this weekend",
 * "next month", "June", "next 10 days", "June 15 to June 20") into concrete
 * day-granular range timestamps anchored at `anchorMs` in `timezone`. Built
 * for direct user queries, so relative phrases are always trusted. Returns
 * null when the text does not name a resolvable date or range.
 */
export function resolveTimingRange(input: {
	text: string;
	anchorMs: number;
	timezone?: string | null;
	dateFormatPreference?: DateFormatPreference | null;
}): {
	rangeStartAt: number;
	rangeEndAt: number;
	rangeLabel: string;
} | null;
export function resolveParsedExtractionCandidates(
	candidates: ParsedExtractionCandidate[],
	context: {
		sentAt?: number | null;
		receivedAt: number;
		timezone?: string | null;
		dateFormatPreference?: DateFormatPreference | null;
	},
): ResolvedExtractionCandidate[];
export function mergeDependentPrepCandidates(
	candidates: ParsedExtractionCandidate[],
	options?: MergeDependentPrepCandidatesOptions,
): ParsedExtractionCandidate[];
export function buildCandidateFingerprint(
	candidate: ParsedExtractionCandidate,
): string;
export function dedupeCandidates(
	candidates: ParsedExtractionCandidate[],
	makeFingerprint?: (candidate: ParsedExtractionCandidate) => string,
): PersistedExtractionCandidate[];
