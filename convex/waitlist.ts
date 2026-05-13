import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { waitlistAggregate } from "./lib/waitlistAggregate";

export const getWaitlistCount = query({
	args: {},
	handler: async (ctx) => await waitlistAggregate.count(ctx),
});

/**
 * @deprecated The public waitlist is closed. Keep this mutation as a no-op so
 * older deployed clients receive a stable response instead of a missing
 * function error.
 */
export const joinWaitlist = mutation({
	args: {
		email: v.string(),
		hookVariant: v.optional(v.string()),
	},
	handler: () => {
		return {
			joined: false,
			message: "The waitlist is closed. You can now create an account instead.",
		};
	},
});
