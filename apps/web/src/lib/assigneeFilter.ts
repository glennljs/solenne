import type { Id } from "@convex/_generated/dataModel";

export type AssigneeFilterValue = "mine" | "everyone" | Id<"users">;

const STORAGE_KEY = "solenne.inboxAssigneeFilter";

export const readPersistedAssigneeFilter = (): AssigneeFilterValue => {
	if (typeof window === "undefined") return "everyone";
	const value = window.localStorage.getItem(STORAGE_KEY);
	if (value === "mine") return "mine";
	if (value === "everyone" || value === "all") return "everyone";
	if (value && value.length > 0) return value as Id<"users">;
	return "everyone";
};

export const writePersistedAssigneeFilter = (value: AssigneeFilterValue) => {
	if (typeof window === "undefined") return;
	window.localStorage.setItem(STORAGE_KEY, value);
};

export const normalizeAssigneeFilter = (
	value: AssigneeFilterValue,
	availableUserIds: readonly Id<"users">[],
): AssigneeFilterValue => {
	if (value === "mine" || value === "everyone") return value;
	return availableUserIds.includes(value) ? value : "everyone";
};

export const matchesAssigneeFilter = (
	ownerUserId: Id<"users"> | undefined,
	filter: AssigneeFilterValue,
	currentUserId: Id<"users"> | undefined,
): boolean => {
	if (filter === "everyone") return true;
	if (filter === "mine") {
		return (
			currentUserId !== undefined &&
			ownerUserId !== undefined &&
			ownerUserId === currentUserId
		);
	}
	return ownerUserId === filter;
};

export const getAssigneeFilterAnalyticsValue = (
	value: AssigneeFilterValue,
): "mine" | "everyone" | "user" => {
	if (value === "mine") return "mine";
	if (value === "everyone") return "everyone";
	return "user";
};
