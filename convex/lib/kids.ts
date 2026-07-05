import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

// Small bounded list: MAX_KIDS_PER_HOUSEHOLD caps writes, so take(100) is a
// safety margin, not a pagination concern.
const KID_LIST_LIMIT = 100;

export async function listKidsForHousehold(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
): Promise<Doc<"kids">[]> {
	return await ctx.db
		.query("kids")
		.withIndex("by_householdId", (q) => q.eq("householdId", householdId))
		.take(KID_LIST_LIMIT);
}

export async function listActiveKidsForHousehold(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
): Promise<Doc<"kids">[]> {
	const kids = await listKidsForHousehold(ctx, householdId);
	return kids.filter((kid) => kid.archivedAt === undefined);
}

// Matching is case/accent-insensitive but otherwise exact — never fuzzy — so a
// wrong-kid tag (worse than no tag) can only come from the household's own
// configured names.
export function normalizeKidName(value: string): string {
	return value
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/\s+/g, " ")
		.trim();
}

export type KidNameEntry = {
	kidId: Id<"kids">;
	name: string;
	aliases?: string[];
};

/**
 * Resolve an extractor-emitted kid name to a kid id by exact normalized match
 * against names and aliases. Returns undefined (drop the tag silently) when
 * nothing matches or when the name matches more than one kid.
 */
export function resolveKidNameToKidId(
	kids: readonly KidNameEntry[],
	kidName: string | undefined | null,
): Id<"kids"> | undefined {
	if (!kidName) return undefined;
	const needle = normalizeKidName(kidName);
	if (!needle) return undefined;
	const matched = new Set<Id<"kids">>();
	for (const kid of kids) {
		const candidates = [kid.name, ...(kid.aliases ?? [])];
		if (candidates.some((name) => normalizeKidName(name) === needle)) {
			matched.add(kid.kidId);
		}
	}
	if (matched.size !== 1) return undefined;
	return [...matched][0];
}

/**
 * Assert a client-supplied kidId belongs to the given household. Archived kids
 * stay valid targets so historical items keep resolving and approvals of older
 * candidates still carry their tag.
 */
export async function requireKidInHousehold(
	ctx: QueryCtx | MutationCtx,
	householdId: Id<"households">,
	kidId: Id<"kids"> | null | undefined,
): Promise<void> {
	if (kidId === null || kidId === undefined) return;
	const kid = await ctx.db.get(kidId);
	if (!kid || kid.householdId !== householdId) {
		throw new ConvexError("Kid does not belong to this household");
	}
}
