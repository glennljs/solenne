import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

type HouseholdMemberProfileSnapshot = {
	userEmail: Doc<"householdMembers">["userEmail"];
	userName: Doc<"householdMembers">["userName"];
};

type HouseholdMemberProfileSyncCtx = {
	db: Pick<MutationCtx["db"], "get" | "patch" | "query">;
};

export function getHouseholdMemberProfileSnapshot(
	user: Pick<Doc<"users">, "email" | "name"> | null,
): HouseholdMemberProfileSnapshot {
	return {
		userEmail: user?.email,
		userName: user?.name,
	};
}

export async function syncHouseholdMemberProfilesForUser(
	ctx: HouseholdMemberProfileSyncCtx,
	userId: Id<"users">,
	user?: Doc<"users"> | null,
) {
	const currentUser = user ?? (await ctx.db.get(userId));
	if (!currentUser) {
		return;
	}

	const snapshot = getHouseholdMemberProfileSnapshot(currentUser);
	const memberships = await ctx.db
		.query("householdMembers")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.take(100);

	for (const membership of memberships) {
		if (
			membership.userName === snapshot.userName &&
			membership.userEmail === snapshot.userEmail
		) {
			continue;
		}

		await ctx.db.patch(membership._id, snapshot);
	}
}
