import { v } from "convex/values";
import { mutation } from "./_generated/server";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const joinWaitlist = mutation({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();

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

    await ctx.db.insert("waitlist", {
      email,
      submittedAt: Date.now(),
    });

    return {
      joined: true,
      message: "You're on the waitlist. We'll reach out when access opens.",
    };
  },
});
