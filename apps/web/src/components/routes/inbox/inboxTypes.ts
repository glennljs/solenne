import type { Id } from "@convex/_generated/dataModel";

export type InboxItem = {
	_id: Id<"items">;
	actionability: "action" | "fyi";
	type: string;
	title: string;
	summary?: string;
	location?: string;
	primaryDateAt?: number;
	dueAt?: number;
	startAt?: number;
	endAt?: number;
	allDay?: boolean;
	status: string;
	ownerUserId?: Id<"users">;
};

export type AssigneeLabelGetter = (item: InboxItem) => string | null;
