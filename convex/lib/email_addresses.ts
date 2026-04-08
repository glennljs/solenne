/**
 * Keep backend email canonicalization deliberately conservative.
 * We normalize whitespace and casing only, without provider-specific rewrites.
 */
export function normalizeEmailAddress(email: string): string {
	return email.trim().toLowerCase();
}
