import { api } from "@convex/_generated/api";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@solenne/ui";
import { useState } from "react";
import { PlanningItemDetailHeader } from "@/components/planning/PlanningItemDetailHeader";
import { mapHouseholdMembersToDetailOptions } from "@/components/planning/PlanningItemDetailPanel";
import { PlanningItemDetailTitleField } from "@/components/planning/PlanningItemDetailTitleField";
import { PlanningItemFormFields } from "@/components/planning/PlanningItemFormFields";
import {
	buildEditablePlanningPayload,
	focusPlanningValidationField,
	getPlanningFormValidationError,
} from "@/components/planning/planningItemDrawerShared";
import { QuickCreateDraftList } from "@/components/planning/QuickCreateDraftList";
import {
	buildEditedQuickCreateDraft,
	draftToFormState,
	type QuickCreateDraft,
} from "@/components/planning/quickCreateShared";
import { usePlanningItemDrawerDraft } from "@/components/planning/usePlanningItemDrawerDraft";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import {
	type AssistantProposal,
	buildCreateItemsEditedPayload,
} from "./askShared";

interface ProposalEditDrawerProps {
	proposal: AssistantProposal;
	open: boolean;
	busy: boolean;
	onOpenChange: (open: boolean) => void;
	onConfirm: (editedPayload: { drafts: QuickCreateDraft[] }) => void;
}

const EMPTY_CREATED_INDICES = new Set<number>();

// Edit-before-confirm for a createItems proposal (PRD §9.3). Reuses the shared
// planning form kernel, but on confirm it hands an editedPayload back to
// confirmProposal rather than writing directly — the proposal stays the source of
// truth and is re-validated server-side.
export const ProposalEditDrawer = ({
	proposal,
	open,
	busy,
	onOpenChange,
	onConfirm,
}: ProposalEditDrawerProps) => {
	const drafts = Array.isArray(proposal.payload?.drafts)
		? (proposal.payload.drafts as QuickCreateDraft[])
		: [];
	const householdMembers = useQuery(
		api.household_members.getMembersWithUsers,
		open ? { householdId: proposal.householdId } : "skip",
	);
	const memberOptions = mapHouseholdMembersToDetailOptions(householdMembers);

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				className="max-w-md gap-0 border-l border-oat bg-surface p-0 shadow-lg"
				style={{
					width: "100%",
					maxWidth: "28rem",
					padding: 0,
					gap: 0,
					background: "var(--color-surface)",
				}}
			>
				<SheetTitle className="sr-only">Edit before adding</SheetTitle>
				<SheetDescription className="sr-only">
					Review and edit proposed items before they are saved.
				</SheetDescription>
				{open && drafts.length > 0 ? (
					<ProposalEditFlow
						drafts={drafts}
						busy={busy}
						householdMembers={memberOptions}
						onClose={() => onOpenChange(false)}
						onConfirm={onConfirm}
					/>
				) : null}
			</SheetContent>
		</Sheet>
	);
};

const ProposalEditFlow = ({
	drafts: initialDrafts,
	busy,
	householdMembers,
	onClose,
	onConfirm,
}: {
	drafts: QuickCreateDraft[];
	busy: boolean;
	householdMembers: ReturnType<typeof mapHouseholdMembersToDetailOptions>;
	onClose: () => void;
	onConfirm: (editedPayload: { drafts: QuickCreateDraft[] }) => void;
}) => {
	const [drafts, setDrafts] = useState(initialDrafts);
	const [editingIndex, setEditingIndex] = useState<number | null>(null);
	const editingDraft =
		editingIndex === null ? null : (drafts[editingIndex] ?? null);

	if (editingDraft) {
		return (
			<ProposalEditForm
				draft={editingDraft}
				busy={busy}
				householdMembers={householdMembers}
				onCancel={() => setEditingIndex(null)}
				onSaveDraft={(payload) => {
					const nextDraft = buildEditedQuickCreateDraft(payload, editingDraft);
					setDrafts((current) =>
						current.map((draft, index) =>
							index === editingIndex ? nextDraft : draft,
						),
					);
					setEditingIndex(null);
				}}
			/>
		);
	}

	return (
		<>
			<PlanningItemDetailHeader
				itemType={drafts[0]?.type ?? "task"}
				onClose={onClose}
			/>
			<div className="flex-1 overflow-y-auto">
				<div className="flex flex-col gap-4 px-5 pb-6 pt-5">
					<QuickCreateDraftList
						drafts={drafts}
						busy={busy}
						createdIndices={EMPTY_CREATED_INDICES}
						onEditDraft={setEditingIndex}
						onAddAll={() => onConfirm(buildCreateItemsEditedPayload(drafts))}
						primaryActionLabel={busy ? "Saving…" : "Confirm & add"}
					/>
				</div>
			</div>
		</>
	);
};

const ProposalEditForm = ({
	draft,
	busy,
	householdMembers,
	onCancel,
	onSaveDraft,
}: {
	draft: QuickCreateDraft;
	busy: boolean;
	householdMembers: ReturnType<typeof mapHouseholdMembersToDetailOptions>;
	onCancel: () => void;
	onSaveDraft: (
		payload: ReturnType<typeof buildEditablePlanningPayload>,
	) => void;
}) => {
	const { form, updateField, updateTimingMode, handleAllDayChange } =
		usePlanningItemDrawerDraft({ initialForm: draftToFormState(draft) });
	const [showErrors, setShowErrors] = useState(false);

	const handleSaveDraft = () => {
		const validationError = getPlanningFormValidationError(form);
		if (validationError) {
			setShowErrors(true);
			focusPlanningValidationField(validationError.field);
			return;
		}
		onSaveDraft(buildEditablePlanningPayload(form));
	};

	const validationError = showErrors
		? getPlanningFormValidationError(form)
		: null;

	return (
		<>
			<PlanningItemDetailHeader itemType={form.itemType} onClose={onCancel} />
			<div className="flex-1 overflow-y-auto">
				<div className="flex flex-col gap-6 px-5 pb-6 pt-5">
					<section className="space-y-3">
						<label htmlFor="planning-item-title" className="sr-only">
							Title
						</label>
						<PlanningItemDetailTitleField
							value={form.title}
							onChange={(value) => updateField("title", value)}
							error={
								validationError?.field === "title"
									? validationError.message
									: null
							}
						/>
					</section>

					<div className="h-px w-full bg-oat-light" />

					<PlanningItemFormFields
						form={form}
						showAssignee
						showRecurrence
						householdMembers={householdMembers}
						onFieldChange={updateField}
						onAllDayChange={handleAllDayChange}
						onTimingModeChange={updateTimingMode}
						onInteraction={() => undefined}
						fieldErrors={{
							startAt:
								validationError?.field === "startAt"
									? validationError.message
									: null,
							endAt:
								validationError?.field === "endAt"
									? validationError.message
									: null,
							dueAt:
								validationError?.field === "dueAt"
									? validationError.message
									: null,
							recurrenceInterval:
								validationError?.field === "recurrenceInterval"
									? validationError.message
									: null,
							recurrenceUntil:
								validationError?.field === "recurrenceUntil"
									? validationError.message
									: null,
							recurrenceCount:
								validationError?.field === "recurrenceCount"
									? validationError.message
									: null,
						}}
					/>
				</div>
			</div>
			<div className="shrink-0 border-t border-oat-light bg-surface px-5 py-4">
				{validationError ? (
					<p role="alert" className="m-0 mb-3 text-sm text-type-deadline">
						{validationError.message}
					</p>
				) : null}
				<button
					type="button"
					onClick={handleSaveDraft}
					disabled={busy}
					className="w-full rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
				>
					Back to drafts
				</button>
			</div>
		</>
	);
};
