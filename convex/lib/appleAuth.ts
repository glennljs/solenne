import type { AppleProfile } from "@auth/core/providers/apple";
import { normalizeEmailAddress } from "./email_addresses";

const isAppleEmailVerified = (value: AppleProfile["email_verified"]) =>
	value === true || value === "true";

export function buildAppleAuthProfile(profile: AppleProfile) {
	const firstName = profile.user?.name.firstName?.trim();
	const lastName = profile.user?.name.lastName?.trim();
	const fullName = [firstName, lastName].filter(Boolean).join(" ");
	const name = fullName || profile.email;

	return {
		id: profile.sub,
		name,
		email: normalizeEmailAddress(profile.email),
		image: null,
		emailVerified: isAppleEmailVerified(profile.email_verified),
	};
}
