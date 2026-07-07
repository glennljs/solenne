import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { normalizeActionability } from "./actionability";
import { normalizeEditablePlanningRecordFields } from "./editable_planning_record";
import { getSoleActiveHouseholdMemberUserId } from "./helpers";

export type EditableItemArgs = {
	actionability: "action" | "fyi";
	type: Doc<"items">["type"];
	title: string;
	summary: string | null;
	location: string | null;
	ownerUserId?: Id<"users"> | null;
	kidId?: Id<"kids"> | null;
	dueAt: number | null;
	startAt: number | null;
	endAt: number | null;
	allDay: boolean | null;
};

export function normalizeEditableItemPatch(args: EditableItemArgs) {
	const normalized = normalizeEditablePlanningRecordFields(args);
	return {
		actionability: normalizeActionability(args.actionability),
		type: args.type,
		ownerUserId:
			args.ownerUserId === undefined
				? undefined
				: (args.ownerUserId ?? undefined),
		// The key must be absent (not `undefined`) when kidId wasn't supplied:
		// a patched `kidId: undefined` would clear existing tags on edits from
		// clients that don't send the field.
		...(args.kidId === undefined ? {} : { kidId: args.kidId ?? undefined }),
		...normalized,
		primaryDateAt: normalized.startAt ?? normalized.dueAt,
	};
}

export async function resolveCreateItemFields(
	ctx: MutationCtx,
	householdId: Id<"households">,
	fields: EditableItemArgs,
	allowUnassigned: boolean | undefined,
): Promise<EditableItemArgs> {
	if (
		fields.ownerUserId !== undefined &&
		(fields.ownerUserId !== null || allowUnassigned === true)
	) {
		return fields;
	}
	const soleOwnerUserId = await getSoleActiveHouseholdMemberUserId(
		ctx,
		householdId,
	);
	if (!soleOwnerUserId) return fields;
	return { ...fields, ownerUserId: soleOwnerUserId };
}
