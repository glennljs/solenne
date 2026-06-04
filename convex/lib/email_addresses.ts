/**
 * Keep backend email canonicalization deliberately conservative.
 * We normalize whitespace and casing only, without provider-specific rewrites.
 */
export function normalizeEmailAddress(email: string): string {
	return email.trim().toLowerCase();
}

export function getEmailUsername(email: string): string {
	const atIndex = email.indexOf("@");
	if (atIndex === -1) {
		return email; // Return as-is if not a valid email.
	}
	return email.substring(0, atIndex);
}
