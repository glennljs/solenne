import type { Id } from "@convex/_generated/dataModel";

export type InboxItemStatus = "new" | "active" | "done" | "dismissed";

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
	status: InboxItemStatus;
	ownerUserId?: Id<"users">;
	kidId?: Id<"kids">;
	completedAt?: number;
};

export type AssigneeLabelGetter = (item: InboxItem) => string | null;
