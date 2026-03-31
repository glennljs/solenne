import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

export const onMessageIngested = internalMutation({
	args: { messageId: v.id("messages") },
	handler: async (_ctx, _args) => {
		return null;
	},
});
