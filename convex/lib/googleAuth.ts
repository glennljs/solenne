import type { GoogleProfile } from "@auth/core/providers/google";
import { normalizeEmailAddress } from "./email_addresses";

export function buildGoogleAuthProfile(profile: GoogleProfile) {
	return {
		id: profile.sub,
		name: profile.name,
		email: normalizeEmailAddress(profile.email),
		image: profile.picture,
		emailVerified: profile.email_verified,
	};
}
