import type {
	Actionability,
	ItemType,
	NoCandidateReason,
	ResolvedExtractionCandidate,
} from "@solenne/email-extraction-core";

export type EvalExpectedCandidate = {
	itemType: ItemType;
	actionability?: Actionability;
	title: string;
	titleAliases?: string[];
	dueAtIso?: string | number | null;
	startAtIso?: string | number | null;
	endAtIso?: string | number | null;
	allDay?: boolean | null;
	requiresReview?: boolean;
	kidName?: string | null;
};

export type NormalizedCandidate = {
	actionability: Actionability;
	itemType: ItemType | null;
	title: string | null;
	titleAliases: string[];
	summary: string | null;
	location: string | null;
	dueAtIso: string | null;
	startAtIso: string | null;
	endAtIso: string | null;
	allDay: boolean | null;
	confidenceScore: number | null;
	requiresReview: boolean;
	evidenceText: string | null;
	kidName: string | null;
};

export function normalizeInline(value: unknown): string | null;
export function normalizeMultiline(value: unknown): string | null;
export function normalizeTimestamp(value: unknown): string | null;
export function validateEvalCase(testCase: unknown): void;
export function normalizeCandidate(candidate: Record<string, unknown>): NormalizedCandidate;
export function normalizeModelResponse(
	payload: unknown,
	email?: Record<string, unknown> | null,
): {
	candidates: ResolvedExtractionCandidate[];
	noCandidateReason: NoCandidateReason | null;
};
