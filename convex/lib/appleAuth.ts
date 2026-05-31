import type { AppleProfile } from "@auth/core/providers/apple";
import { getEmailUsername, normalizeEmailAddress } from "./email_addresses";

const isAppleEmailVerified = (value: AppleProfile["email_verified"]) =>
	value === true || value === "true";

export function buildAppleAuthProfile(profile: AppleProfile) {
	const firstName =
		typeof profile.user?.name?.firstName === "string"
			? profile.user.name.firstName.trim()
			: "";
	const lastName =
		typeof profile.user?.name?.lastName === "string"
			? profile.user.name.lastName.trim()
			: "";
	const fullName = [firstName, lastName].filter(Boolean).join(" ");
	const email =
		typeof profile.email === "string"
			? normalizeEmailAddress(profile.email)
			: undefined;

	const emailUsername = 
		typeof profile.email === "string" 
			? getEmailUsername(profile.email)
			: undefined;

	const name = fullName || emailUsername || "Apple user";

	return {
		id: profile.sub,
		name,
		...(email ? { email } : {}),
		emailVerified:
			Boolean(email) && isAppleEmailVerified(profile.email_verified),
	};
}
