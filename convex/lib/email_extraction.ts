import {
	buildCandidateFingerprint as buildSharedCandidateFingerprint,
	dedupeCandidates as dedupeSharedCandidates,
	isItemType,
	mergeDependentPrepCandidates as mergeSharedDependentPrepCandidates,
	type NoCandidateReason,
	type ParsedExtractionCandidate,
	parseExtractionResponse as parseSharedExtractionResponse,
	parseNoCandidateReason as parseSharedNoCandidateReason,
	EXTRACTION_PROMPT_VERSION as SHARED_EXTRACTION_PROMPT_VERSION,
	type ExtractionMessageInput as SharedExtractionMessageInput,
	type PersistedExtractionCandidate as SharedPersistedExtractionCandidate,
} from "@solenne/email-extraction-core/shared";

export const EXTRACTION_PROMPT_VERSION = SHARED_EXTRACTION_PROMPT_VERSION;

export type ExtractionMessageInput = SharedExtractionMessageInput;

export type CanonicalizedEmailInput = {
	extractionText: string;
};

export type PersistedExtractionCandidate = SharedPersistedExtractionCandidate;

type RawCandidate = ParsedExtractionCandidate;

export function parseExtractionResponse(payload: unknown): RawCandidate[] {
	return parseSharedExtractionResponse(payload);
}

export function parseNoCandidateReason(
	payload: unknown,
): NoCandidateReason | undefined {
	return parseSharedNoCandidateReason(payload);
}

export function mergeDependentPrepCandidates(
	candidates: RawCandidate[],
): RawCandidate[] {
	return mergeSharedDependentPrepCandidates(candidates);
}

export function buildCandidateFingerprint(candidate: RawCandidate): string {
	return buildSharedCandidateFingerprint(candidate);
}

export function dedupeCandidates(
	candidates: RawCandidate[],
	makeFingerprint: (candidate: RawCandidate) => string,
): PersistedExtractionCandidate[] {
	return dedupeSharedCandidates(
		mergeSharedDependentPrepCandidates(candidates),
		makeFingerprint,
	);
}

export { isItemType };
