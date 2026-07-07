import type { Id } from "@convex/_generated/dataModel";
import {
	draftToCreateItemDraft,
	type CreateFromAssistantArgs as SharedCreateFromAssistantArgs,
	type QuickCreateDraft as SharedQuickCreateDraft,
} from "@solenne/planning";
import {
	createFormState,
	createRecordFromDraft,
	type PlanningFormState,
} from "./planningItemDrawerShared";

// Draft helpers now live in `@solenne/planning` so web and mobile share one
// implementation. Re-exported here to keep existing web import sites stable.
export {
	buildCreateFromAssistantArgs,
	buildEditedQuickCreateDraft,
	draftToEditablePlanningPayload,
	getDraftDateLabel,
	getDraftRecurrenceLabel,
} from "@solenne/planning";

export type QuickCreateDraft = SharedQuickCreateDraft<Id<"users">, Id<"kids">>;
export type CreateFromAssistantArgs = SharedCreateFromAssistantArgs<
	Id<"users">,
	Id<"kids">
>;

// Convert a parsed draft into the create-drawer form state, reusing the same
// record→form path the manual/candidate flows use so timing mode and all-day are
// resolved identically. Stays web-only: it depends on the web drawer's
// DrawerRecord shape (planningItemDrawerShared), not just the pure planning core.
export const draftToFormState = (draft: QuickCreateDraft): PlanningFormState =>
	createFormState(createRecordFromDraft(draftToCreateItemDraft(draft)));
