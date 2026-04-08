import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { syncHouseholdMemberProfilesForUser } from "./lib/householdMemberProfiles";

function validatePasswordRequirements(password: string) {
	if (!password || password.length < 8) {
		throw new Error("Invalid password");
	}
}

function normalizeEmail(email: string) {
	return email.trim().toLowerCase();
}

function getPasswordProfile(params: Record<string, unknown>) {
	const email = typeof params.email === "string" ? params.email : "";
	return {
		email: normalizeEmail(email),
	};
}

export const { auth, signIn, signOut, store } = convexAuth({
	providers: [
		Password({
			profile: getPasswordProfile,
			validatePasswordRequirements,
		}),
	],
	callbacks: {
		afterUserCreatedOrUpdated: async (ctx, args) => {
			const now = Date.now();
			const patch: { createdAt?: number; updatedAt: number } = {
				updatedAt: now,
			};
			if (args.existingUserId === null) {
				patch.createdAt = now;
			}
			await ctx.db.patch(args.userId, patch);
			await syncHouseholdMemberProfilesForUser(ctx, args.userId);
		},
	},
});
