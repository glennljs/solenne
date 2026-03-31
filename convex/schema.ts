import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
	...authTables,

	waitlist: defineTable({
		email: v.string(),
		submittedAt: v.number(),
	}).index("by_email", ["email"]),

	households: defineTable({
		name: v.string(),
		createdBy: v.id("users"),
		createdAt: v.number(),
	}).index("by_created_by", ["createdBy"]),

	household_members: defineTable({
		householdId: v.id("households"),
		userId: v.id("users"),
		role: v.union(v.literal("owner"), v.literal("member")),
		joinedAt: v.number(),
	})
		.index("by_household", ["householdId"])
		.index("by_user", ["userId"])
		.index("by_household_and_user", ["householdId", "userId"]),

	invite_tokens: defineTable({
		householdId: v.id("households"),
		token: v.string(),
		role: v.union(v.literal("owner"), v.literal("member")),
		createdBy: v.id("users"),
		expiresAt: v.number(),
		usedAt: v.optional(v.number()),
	}).index("by_token", ["token"]),
});
