import {
	buildExtractionText,
	buildCandidateFingerprint as buildSharedCandidateFingerprint,
	dedupeCandidates as dedupeSharedCandidates,
	isItemType,
	type ParsedExtractionCandidate,
	parseExtractionResponse as parseSharedExtractionResponse,
	EXTRACTION_PROMPT_VERSION as SHARED_EXTRACTION_PROMPT_VERSION,
	type ExtractionMessageInput as SharedExtractionMessageInput,
	type PersistedExtractionCandidate as SharedPersistedExtractionCandidate,
} from "@solenne/email-extraction-core";

export const EXTRACTION_PROMPT_VERSION = SHARED_EXTRACTION_PROMPT_VERSION;

export type ExtractionMessageInput = SharedExtractionMessageInput;

export type CanonicalizedEmailInput = {
	extractionText: string;
};

export type PersistedExtractionCandidate = SharedPersistedExtractionCandidate;

type RawCandidate = ParsedExtractionCandidate;

export function canonicalizeMessageForExtraction(
	message: ExtractionMessageInput,
): CanonicalizedEmailInput {
	return { extractionText: buildExtractionText(message) };
}

export function parseExtractionResponse(payload: unknown): RawCandidate[] {
	return parseSharedExtractionResponse(payload);
}

export function buildCandidateFingerprint(candidate: RawCandidate): string {
	return buildSharedCandidateFingerprint(candidate);
}

export function dedupeCandidates(
	candidates: RawCandidate[],
	makeFingerprint: (candidate: RawCandidate) => string,
): PersistedExtractionCandidate[] {
	return dedupeSharedCandidates(candidates, makeFingerprint);
}

export { isItemType };
