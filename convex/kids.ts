import {
	isKidColorToken,
	MAX_KID_ALIASES,
	MAX_KID_NAME_LENGTH,
	MAX_KIDS_PER_HOUSEHOLD,
	pickNextKidColor,
} from "@solenne/constants";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { type MutationCtx, mutation, query } from "./_generated/server";
import {
	requireHouseholdMember,
	requireHouseholdMemberForQuery,
} from "./lib/helpers";
import { listKidsForHousehold, normalizeKidName } from "./lib/kids";

function cleanKidName(name: string): string {
	const cleaned = name.replace(/\s+/g, " ").trim();
	if (!cleaned) throw new ConvexError("Kid name is required");
	if (cleaned.length > MAX_KID_NAME_LENGTH) {
		throw new ConvexError("Kid name is too long");
	}
	return cleaned;
}

function cleanKidAliases(aliases: string[] | undefined): string[] | undefined {
	if (aliases === undefined) return undefined;
	const seen = new Set<string>();
	const cleaned: string[] = [];
	for (const alias of aliases) {
		const value = alias.replace(/\s+/g, " ").trim();
		if (!value || value.length > MAX_KID_NAME_LENGTH) continue;
		const normalized = normalizeKidName(value);
		if (seen.has(normalized)) continue;
		seen.add(normalized);
		cleaned.push(value);
	}
	return cleaned.slice(0, MAX_KID_ALIASES);
}

function requireValidColor(color: string): string {
	if (!isKidColorToken(color)) {
		throw new ConvexError("Unknown kid color");
	}
	return color;
}

// Duplicate active names would make extraction matches ambiguous (the tag is
// then dropped), so block them at write time.
async function assertNameAvailable(
	ctx: MutationCtx,
	householdId: Id<"households">,
	name: string,
	excludeKidId?: Id<"kids">,
) {
	const normalized = normalizeKidName(name);
	const kids = await listKidsForHousehold(ctx, householdId);
	const conflict = kids.some(
		(kid) =>
			kid._id !== excludeKidId &&
			kid.archivedAt === undefined &&
			normalizeKidName(kid.name) === normalized,
	);
	if (conflict) {
		throw new ConvexError("A kid with this name already exists");
	}
}

async function requireKidAndMembership(
	ctx: MutationCtx,
	kidId: Id<"kids">,
): Promise<Doc<"kids">> {
	const kid = await ctx.db.get(kidId);
	if (!kid) throw new ConvexError("Kid not found");
	await requireHouseholdMember(ctx, kid.householdId);
	return kid;
}

export const list = query({
	args: {
		householdId: v.id("households"),
		includeArchived: v.optional(v.boolean()),
	},
	handler: async (ctx, args) => {
		if (!(await requireHouseholdMemberForQuery(ctx, args.householdId)))
			return [];
		const kids = await listKidsForHousehold(ctx, args.householdId);
		const visible =
			args.includeArchived === true
				? kids
				: kids.filter((kid) => kid.archivedAt === undefined);
		return visible
			.sort((a, b) => a.createdAt - b.createdAt)
			.map((kid) => ({
				_id: kid._id,
				name: kid.name,
				aliases: kid.aliases ?? [],
				color: kid.color,
				archivedAt: kid.archivedAt,
				createdAt: kid.createdAt,
			}));
	},
});

export const create = mutation({
	args: {
		householdId: v.id("households"),
		name: v.string(),
		color: v.optional(v.string()),
		aliases: v.optional(v.array(v.string())),
	},
	handler: async (ctx, args) => {
		await requireHouseholdMember(ctx, args.householdId);
		const name = cleanKidName(args.name);
		const kids = await listKidsForHousehold(ctx, args.householdId);
		const activeKids = kids.filter((kid) => kid.archivedAt === undefined);
		if (activeKids.length >= MAX_KIDS_PER_HOUSEHOLD) {
			throw new ConvexError("Kid limit reached for this household");
		}
		await assertNameAvailable(ctx, args.householdId, name);
		const color =
			args.color !== undefined
				? requireValidColor(args.color)
				: pickNextKidColor(activeKids.map((kid) => kid.color));
		const now = Date.now();
		const kidId = await ctx.db.insert("kids", {
			householdId: args.householdId,
			name,
			aliases: cleanKidAliases(args.aliases),
			color,
			createdAt: now,
			updatedAt: now,
		});
		return { kidId };
	},
});

export const rename = mutation({
	args: {
		kidId: v.id("kids"),
		name: v.string(),
	},
	handler: async (ctx, args) => {
		const kid = await requireKidAndMembership(ctx, args.kidId);
		const name = cleanKidName(args.name);
		await assertNameAvailable(ctx, kid.householdId, name, kid._id);
		await ctx.db.patch(kid._id, { name, updatedAt: Date.now() });
		return { kidId: kid._id };
	},
});

export const setAliases = mutation({
	args: {
		kidId: v.id("kids"),
		aliases: v.array(v.string()),
	},
	handler: async (ctx, args) => {
		const kid = await requireKidAndMembership(ctx, args.kidId);
		await ctx.db.patch(kid._id, {
			aliases: cleanKidAliases(args.aliases) ?? [],
			updatedAt: Date.now(),
		});
		return { kidId: kid._id };
	},
});

export const setColor = mutation({
	args: {
		kidId: v.id("kids"),
		color: v.string(),
	},
	handler: async (ctx, args) => {
		const kid = await requireKidAndMembership(ctx, args.kidId);
		await ctx.db.patch(kid._id, {
			color: requireValidColor(args.color),
			updatedAt: Date.now(),
		});
		return { kidId: kid._id };
	},
});

export const archive = mutation({
	args: {
		kidId: v.id("kids"),
	},
	handler: async (ctx, args) => {
		const kid = await requireKidAndMembership(ctx, args.kidId);
		if (kid.archivedAt !== undefined) return { kidId: kid._id };
		await ctx.db.patch(kid._id, {
			archivedAt: Date.now(),
			updatedAt: Date.now(),
		});
		return { kidId: kid._id };
	},
});

export const unarchive = mutation({
	args: {
		kidId: v.id("kids"),
	},
	handler: async (ctx, args) => {
		const kid = await requireKidAndMembership(ctx, args.kidId);
		if (kid.archivedAt === undefined) return { kidId: kid._id };
		// Unarchiving must not reintroduce an ambiguous duplicate name.
		await assertNameAvailable(ctx, kid.householdId, kid.name, kid._id);
		await ctx.db.patch(kid._id, {
			archivedAt: undefined,
			updatedAt: Date.now(),
		});
		return { kidId: kid._id };
	},
});
