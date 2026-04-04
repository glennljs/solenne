import { v } from "convex/values";

export const ACTIONABILITY_VALUES = ["action", "fyi"] as const;

export type Actionability = (typeof ACTIONABILITY_VALUES)[number];

export const actionabilityValidator = v.union(
	v.literal("action"),
	v.literal("fyi"),
);

export function isActionability(value: unknown): value is Actionability {
	return (
		typeof value === "string" &&
		(ACTIONABILITY_VALUES as readonly string[]).includes(value)
	);
}

export function normalizeActionability(value: unknown): Actionability {
	return isActionability(value) ? value : "action";
}
