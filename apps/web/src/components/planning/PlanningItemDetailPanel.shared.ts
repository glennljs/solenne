import type { Id } from "@convex/_generated/dataModel";
import type { DrawerRecord, ItemTypeValue } from "./planningItemDrawerShared";

const MEMBER_COLOR_CLASSES = [
	"bg-sage",
	"bg-type-task",
	"bg-type-form",
	"bg-type-bring",
] as const;

export type PlanningItemDetailMode = "candidate" | "item";

export interface HouseholdMemberOption {
	userId: Id<"users">;
	name: string;
	initials: string;
	colorClass: string;
}

export interface PlanningItemDetailDraft {
	title: string;
	type: ItemTypeValue;
	primaryAt: number | null;
	allDay: boolean;
	ownerUserId: Id<"users"> | "";
	summary: string;
}

export const createDetailDraft = (
	record: DrawerRecord,
): PlanningItemDetailDraft => {
	const primaryDate = record.startAt ?? record.dueAt;

	return {
		title: record.title,
		type: record.itemType,
		primaryAt: primaryDate ?? null,
		allDay: record.allDay ?? false,
		ownerUserId: record.ownerUserId ?? "",
		summary: record.summary ?? "",
	};
};

export const serializePlanningItemDetailDraft = (
	draft: PlanningItemDetailDraft,
) =>
	JSON.stringify([
		draft.title,
		draft.type,
		draft.primaryAt,
		draft.allDay,
		draft.ownerUserId,
		draft.summary,
	]);

export const mapHouseholdMembersToDetailOptions = (
	members:
		| Array<{
				user: {
					_id: Id<"users">;
					email?: string;
					name?: string;
				};
		  }>
		| null
		| undefined,
): HouseholdMemberOption[] =>
	(members ?? []).map(({ user }, index) => {
		const name = user.name ?? user.email ?? "Member";
		const initials = name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0]?.toUpperCase() ?? "")
			.join("");

		return {
			userId: user._id,
			name,
			initials: initials || "M",
			colorClass: MEMBER_COLOR_CLASSES[index % MEMBER_COLOR_CLASSES.length]!,
		};
	});
