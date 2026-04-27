import { api } from "@convex/_generated/api";
import { SheetContent, SheetDescription, SheetTitle } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { log } from "@/lib/logger";
import { PlanningItemDetailHeader } from "./PlanningItemDetailHeader";
import {
	mapHouseholdMembersToDetailOptions,
	PlanningItemDetailPanel,
} from "./PlanningItemDetailPanel";
import { PlanningItemDetailTitleField } from "./PlanningItemDetailTitleField";
import { PlanningItemFormFields } from "./PlanningItemFormFields";
import {
	buildEditablePlanningPayload,
	type DrawerRecord,
	focusPlanningValidationField,
	getPlanningFormValidationError,
	type ItemDrawerData,
	type PlanningFormState,
	type PlanningItemDrawerProps,
} from "./planningItemDrawerShared";
import { usePlanningItemDrawerDraft } from "./usePlanningItemDrawerDraft";

interface PlanningItemDrawerSessionProps {
	mode: PlanningItemDrawerProps["mode"];
	candidate: PlanningItemDrawerProps["candidate"];
	item: ItemDrawerData | null | undefined;
	itemId: PlanningItemDrawerProps["itemId"];
	householdId: PlanningItemDrawerProps["householdId"];
	source: NonNullable<PlanningItemDrawerProps["source"]>;
	record: DrawerRecord | null;
	recordIdentity: string;
	open: boolean;
	onOpenChange: PlanningItemDrawerProps["onOpenChange"];
	onViewFullEmail: PlanningItemDrawerProps["onViewFullEmail"];
}

export const PlanningItemDrawerSession = ({
	mode,
	candidate,
	item,
	itemId,
	householdId,
	source,
	record,
	recordIdentity,
	open,
	onOpenChange,
	onViewFullEmail,
}: PlanningItemDrawerSessionProps) => {
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const flagCandidate = useMutation(api.ingestion.flagCandidate);
	const createItem = useMutation(api.items.create);
	const updateItem = useMutation(api.items.update);
	const dismissItem = useMutation(api.items.dismiss);
	const setItemStatus = useMutation(api.items.setStatus);
	const householdMembers = useQuery(
		api.household_members.getMembersWithUsers,
		mode === "item" && item
			? { householdId: item.householdId }
			: mode === "create" && householdId
				? { householdId }
				: "skip",
	);

	const [actionError, setActionError] = useState<string | null>(null);
	const [flagCategory, setFlagCategory] = useState<string | null>(null);
	const [flagComment, setFlagComment] = useState("");
	const [showFlagForm, setShowFlagForm] = useState(false);
	const [inflightAction, setInflightAction] = useState<string | null>(null);
	const [saveMessage, setSaveMessage] = useState<string | null>(null);
	const [showCreateErrors, setShowCreateErrors] = useState(false);

	const { form, updateField, updateTimingMode, handleAllDayChange } =
		usePlanningItemDrawerDraft({
			record,
			recordIdentity,
			open,
		});

	const resetMessages = () => {
		setActionError(null);
		setSaveMessage(null);
	};

	const saveItemDetailChanges = async (nextForm: PlanningFormState) => {
		if (!itemId || !item) return false;
		const payload = buildEditablePlanningPayload(nextForm);

		await updateItem({
			itemId,
			title: payload.title,
			summary: payload.summary,
			location: payload.location,
			type: payload.type,
			actionability: payload.actionability,
			ownerUserId: payload.ownerUserId,
			allDay: payload.allDay,
			startAt: payload.startAt,
			endAt: payload.endAt,
			dueAt: payload.dueAt,
		});
		return true;
	};

	const saveCandidateDetailChanges = async (nextForm: PlanningFormState) => {
		if (!candidate) return false;
		const payload = buildEditablePlanningPayload(nextForm);

		await updateCandidate({
			candidateId: candidate._id,
			title: payload.title,
			summary: payload.summary,
			location: payload.location,
			itemType: payload.itemType,
			actionability: payload.actionability,
			allDay: payload.allDay,
			startAt: payload.startAt,
			endAt: payload.endAt,
			dueAt: payload.dueAt,
		});
		return true;
	};

	const createManualItem = async () => {
		if (!householdId) return false;
		const payload = buildEditablePlanningPayload(form);
		await createItem({
			householdId,
			title: payload.title,
			summary: payload.summary,
			location: payload.location,
			type: payload.type,
			actionability: payload.actionability,
			ownerUserId: payload.ownerUserId,
			allDay: payload.allDay,
			startAt: payload.startAt,
			endAt: payload.endAt,
			dueAt: payload.dueAt,
		});
		return true;
	};

	const runAction = async (name: string, action: () => Promise<void>) => {
		setInflightAction(name);
		setActionError(null);
		setSaveMessage(null);
		try {
			await action();
		} catch (error) {
			log.error("Planning item drawer action failed", {
				action: name,
				mode,
				source,
				error: error instanceof Error ? error.message : String(error),
			});
			setActionError(
				error instanceof Error ? error.message : "Something went wrong.",
			);
		} finally {
			setInflightAction(null);
		}
	};

	const confidencePercent =
		record?.confidenceScore !== undefined
			? Math.round(record.confidenceScore * 100)
			: null;
	const detailMembers = mapHouseholdMembersToDetailOptions(householdMembers);
	const createValidationError =
		mode === "create" ? getPlanningFormValidationError(form) : null;
	const displayCreateError = showCreateErrors ? createValidationError : null;
	const handleCreate = () => {
		if (createValidationError) {
			setShowCreateErrors(true);
			focusPlanningValidationField(createValidationError.field);
			return;
		}
		void runAction("create", async () => {
			await createManualItem();
			trackEvent("item_created", { source });
			onOpenChange(false);
		});
	};
	const detailTitle =
		record?.title?.trim() ||
		(mode === "candidate" ? "Candidate item details" : "Item details");
	const detailDescription =
		mode === "candidate"
			? "Review and edit the candidate planning item details."
			: "Review and edit the planning item details.";

	useEffect(() => {
		if (open) return;
		setFlagCategory(null);
		setFlagComment("");
		setShowFlagForm(false);
		setActionError(null);
		setSaveMessage(null);
		setShowCreateErrors(false);
	}, [open]);

	return (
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
			{mode === "item" || mode === "candidate" ? (
				<>
					<SheetTitle className="sr-only">{detailTitle}</SheetTitle>
					<SheetDescription className="sr-only">
						{detailDescription}
					</SheetDescription>
					<PlanningItemDetailPanel
						mode={mode}
						record={record}
						recordIdentity={recordIdentity}
						open={open}
						loading={mode === "item" && item === undefined}
						householdMembers={detailMembers}
						inflightAction={inflightAction}
						actionError={actionError}
						saveMessage={saveMessage}
						confidencePercent={mode === "candidate" ? confidencePercent : null}
						showFlagForm={showFlagForm}
						flagCategory={flagCategory}
						flagComment={flagComment}
						onClose={() => onOpenChange(false)}
						onViewFullEmail={onViewFullEmail}
						onInteraction={resetMessages}
						onSave={async (draft) => {
							let saved = false;
							await runAction("save", async () => {
								if (mode === "candidate") {
									await saveCandidateDetailChanges(draft);
									trackEvent("item_updated", { source: "drawer" });
									setSaveMessage("Changes saved.");
								} else {
									await saveItemDetailChanges(draft);
									trackEvent("item_updated", { source: "drawer" });
								}
								saved = true;
							});
							return saved;
						}}
						onApprove={(draft, hasChanges) =>
							void runAction("approve", async () => {
								if (!candidate) return;
								if (hasChanges) {
									await saveCandidateDetailChanges(draft);
									trackEvent("item_updated", { source: "drawer" });
								}
								await approveCandidate({ candidateId: candidate._id });
								trackEvent("inbox_candidate_approved", {
									itemType: candidate.itemType,
								});
								onOpenChange(false);
							})
						}
						onDismissCandidate={() =>
							void runAction("dismiss", async () => {
								if (!candidate) return;
								await dismissCandidate({ candidateId: candidate._id });
								trackEvent("inbox_candidate_dismissed", {
									itemType: candidate.itemType,
								});
								onOpenChange(false);
							})
						}
						onDismissItem={() =>
							void runAction("dismiss", async () => {
								if (!itemId) return;
								await dismissItem({ itemId });
								trackEvent("item_dismissed", { source: "drawer" });
								onOpenChange(false);
							})
						}
						onMarkDone={() =>
							void runAction("markDone", async () => {
								if (!itemId) return;
								await setItemStatus({ itemId, status: "done" });
								trackEvent("inbox_item_status_changed", {
									source: "drawer",
									status: "done",
								});
								onOpenChange(false);
							})
						}
						onMoveToWaiting={() =>
							void runAction("markWaiting", async () => {
								if (!itemId) return;
								await setItemStatus({ itemId, status: "waiting" });
								trackEvent("inbox_item_status_changed", {
									source: "drawer",
									status: "waiting",
								});
								onOpenChange(false);
							})
						}
						onReopen={() =>
							void runAction("reopen", async () => {
								if (!itemId) return;
								await setItemStatus({ itemId, status: "active" });
								trackEvent("inbox_item_status_changed", {
									source: "drawer",
									status: "active",
								});
							})
						}
						onFlagCategoryChange={(value) => {
							setFlagCategory((current) => (current === value ? null : value));
						}}
						onFlagCommentChange={setFlagComment}
						onShowFlagFormChange={setShowFlagForm}
						onFlagSubmit={() =>
							void runAction("flag", async () => {
								if (!candidate) return;
								await flagCandidate({
									candidateId: candidate._id,
									category: flagCategory ?? undefined,
									comment: flagComment.trim() || undefined,
								});
								trackEvent("item_flagged", { source: "drawer" });
								onOpenChange(false);
							})
						}
					/>
				</>
			) : (
				<>
					<SheetTitle className="sr-only">New item</SheetTitle>
					<SheetDescription className="sr-only">
						Create a planning item for your household.
					</SheetDescription>
					<PlanningItemDetailHeader
						itemType={form.itemType}
						onClose={() => onOpenChange(false)}
					/>
					<div className="flex-1 overflow-y-auto">
						<div className="flex flex-col gap-6 px-5 pb-6 pt-5">
							<section className="space-y-3">
								<label htmlFor="planning-item-title" className="sr-only">
									Title
								</label>
								<PlanningItemDetailTitleField
									value={form.title}
									onChange={(value) => {
										updateField("title", value);
										resetMessages();
									}}
									error={
										displayCreateError?.field === "title"
											? displayCreateError.message
											: null
									}
								/>
							</section>

							<div className="h-px w-full bg-oat-light" />

							<PlanningItemFormFields
								form={form}
								showAssignee
								householdMembers={detailMembers}
								onFieldChange={updateField}
								onAllDayChange={handleAllDayChange}
								onTimingModeChange={updateTimingMode}
								onInteraction={resetMessages}
								fieldErrors={{
									startAt:
										displayCreateError?.field === "startAt"
											? displayCreateError.message
											: null,
									endAt:
										displayCreateError?.field === "endAt"
											? displayCreateError.message
											: null,
									dueAt:
										displayCreateError?.field === "dueAt"
											? displayCreateError.message
											: null,
								}}
							/>
						</div>
					</div>
					<div className="shrink-0 border-t border-oat-light bg-surface px-5 py-4">
						<div className="flex flex-col gap-3">
							{displayCreateError ? (
								<p role="alert" className="m-0 text-sm text-type-deadline">
									{displayCreateError.message}
								</p>
							) : null}
							{actionError ? (
								<p role="alert" className="m-0 text-sm text-type-deadline">
									{actionError}
								</p>
							) : null}
							{saveMessage ? (
								<p className="m-0 text-sm text-sage">{saveMessage}</p>
							) : null}
							<button
								type="button"
								onClick={handleCreate}
								disabled={!record || inflightAction !== null}
								className="w-full rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
							>
								{inflightAction === "create" ? "Creating..." : "Create item"}
							</button>
						</div>
					</div>
				</>
			)}
		</SheetContent>
	);
};
