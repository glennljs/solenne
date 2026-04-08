import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { resend } from "./email";
import { normalizeEmailAddress } from "./lib/email_addresses";
import { waitlistAggregate } from "./lib/waitlistAggregate";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WAITLIST_FOLLOW_UP_TEMPLATE_ID = "waitlist-follow-up";

export const getWaitlistCount = query({
	args: {},
	handler: async (ctx) => await waitlistAggregate.count(ctx),
});

export const joinWaitlist = mutation({
	args: {
		email: v.string(),
		hookVariant: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const email = normalizeEmailAddress(args.email);

		if (!emailPattern.test(email)) {
			throw new Error("Enter a valid email address.");
		}

		const existingEntry = await ctx.db
			.query("waitlist")
			.withIndex("by_email", (query) => query.eq("email", email))
			.unique();

		if (existingEntry) {
			return {
				joined: false,
				message: "You're already on the waitlist.",
			};
		}

		const entryId = await ctx.db.insert("waitlist", {
			email,
			submittedAt: Date.now(),
			hookVariant: args.hookVariant,
		});

		const entry = await ctx.db.get(entryId);
		if (!entry) {
			throw new Error("Failed to create waitlist entry.");
		}

		await waitlistAggregate.insertIfDoesNotExist(ctx, entry);

		await resend.sendEmail(ctx, {
			from: process.env.EMAIL_FROM ?? "Glenn <glenn@solenne.life>",
			to: email,
			template: {
				id: WAITLIST_FOLLOW_UP_TEMPLATE_ID,
			},
		});

		return {
			joined: true,
			message: "You're on the waitlist. We'll reach out when access opens.",
		};
	},
});
