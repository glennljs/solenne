import { api } from "@convex/_generated/api";
import { SheetContent, SheetDescription, SheetTitle } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useState } from "react";
import { BillingWritePromptDialog } from "@/components/billing/BillingWritePromptDialog";
import { usePlanningWriteGate } from "@/components/billing/usePlanningWriteGate";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { log } from "@/lib/logger";
import { showUndoToast } from "@/lib/undoToast";
import { EditScopeDialog } from "./EditScopeDialog";
import {
	mapHouseholdMembersToDetailOptions,
	PlanningItemDetailPanel,
} from "./PlanningItemDetailPanel";
import {
	buildEditablePlanningPayload,
	createFormState,
	type DrawerRecord,
	EMPTY_FORM,
	type ItemDrawerData,
	type ItemSeriesInfo,
	type PlanningFormState,
	type PlanningItemDrawerProps,
} from "./planningItemDrawerShared";
import { QuickCreateCreateBody } from "./QuickCreateCreateBody";

interface PlanningItemDrawerSessionProps {
	mode: PlanningItemDrawerProps["mode"];
	candidate: PlanningItemDrawerProps["candidate"];
	item: ItemDrawerData | null | undefined;
	itemId: PlanningItemDrawerProps["itemId"];
	householdId: PlanningItemDrawerProps["householdId"];
	source: NonNullable<PlanningItemDrawerProps["source"]>;
	record: DrawerRecord | null;
	// undefined while item_series.getForItem is still loading; null once it
	// confirms the item is not a series occurrence.
	seriesInfo: ItemSeriesInfo | null | undefined;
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
	seriesInfo,
	recordIdentity,
	open,
	onOpenChange,
	onViewFullEmail,
}: PlanningItemDrawerSessionProps) => {
	const writeGate = usePlanningWriteGate(householdId ?? item?.householdId);
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const flagCandidate = useMutation(api.ingestion.flagCandidate);
	const updateItem = useMutation(api.items.update);
	const dismissItem = useMutation(api.items.dismiss);
	const restoreItem = useMutation(api.items.restore);
	const setItemStatus = useMutation(api.items.setStatus);
	const restoreCandidate = useMutation(api.ingestion.restoreCandidate);
	const updateThisAndFuture = useMutation(api.item_series.updateThisAndFuture);
	const deleteThisAndFuture = useMutation(api.item_series.deleteThisAndFuture);
	const householdMembers = useQuery(
		api.household_members.getMembersWithUsers,
		mode === "item" && item ? { householdId: item.householdId } : "skip",
	);

	const [actionError, setActionError] = useState<string | null>(null);
	const [flagCategory, setFlagCategory] = useState<string | null>(null);
	const [flagComment, setFlagComment] = useState("");
	const [showFlagForm, setShowFlagForm] = useState(false);
	const [inflightAction, setInflightAction] = useState<string | null>(null);
	const [saveMessage, setSaveMessage] = useState<string | null>(null);
	// Pending action awaiting a series scope choice ("this" vs "this and
	// future"); non-null only while the scope dialog is open.
	const [pendingScopeAction, setPendingScopeAction] = useState<
		| {
				kind: "save";
				form: PlanningFormState;
				resolve: (saved: boolean) => void;
		  }
		| { kind: "dismiss" }
		| null
	>(null);
	// Occurrences of an active series route through the scope dialog.
	const isSeriesOccurrence =
		mode === "item" && seriesInfo != null && seriesInfo.status === "active";
	// The item doc says it belongs to a series but getForItem hasn't resolved
	// yet: block save/dismiss so the scope dialog (and the recurrence form
	// prefill) can't be skipped by a fast click.
	const seriesInfoPending =
		mode === "item" &&
		item != null &&
		item.seriesId !== undefined &&
		seriesInfo === undefined;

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
			kidId: payload.kidId,
			allDay: payload.allDay,
			startAt: payload.startAt,
			endAt: payload.endAt,
			dueAt: payload.dueAt,
		});
		return true;
	};

	const saveItemThisAndFuture = async (nextForm: PlanningFormState) => {
		if (!itemId) return false;
		const payload = buildEditablePlanningPayload(nextForm);

		await updateThisAndFuture({
			itemId,
			title: payload.title,
			summary: payload.summary,
			location: payload.location,
			type: payload.type,
			actionability: payload.actionability,
			ownerUserId: payload.ownerUserId,
			kidId: payload.kidId,
			allDay: payload.allDay,
			startAt: payload.startAt,
			endAt: payload.endAt,
			dueAt: payload.dueAt,
			recurrence: payload.recurrence,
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
			kidId: payload.kidId,
			allDay: payload.allDay,
			startAt: payload.startAt,
			endAt: payload.endAt,
			dueAt: payload.dueAt,
		});
		return true;
	};

	const dismissSingleOccurrence = async () => {
		if (!itemId) return;
		const priorStatus = item?.status === "new" ? "new" : "active";
		await dismissItem({ itemId });
		trackEvent("item_dismissed", { source: "drawer" });
		onOpenChange(false);
		showUndoToast({
			message: "Item dismissed",
			onUndo: async () => {
				await restoreItem({ itemId, status: priorStatus });
			},
		});
	};

	const handleScopeCancel = () => {
		const pending = pendingScopeAction;
		setPendingScopeAction(null);
		if (pending?.kind === "save") pending.resolve(false);
	};

	const handleScopeSelect = (scope: "occurrence" | "future") => {
		const pending = pendingScopeAction;
		setPendingScopeAction(null);
		if (!pending) return;
		if (pending.kind === "save") {
			void (async () => {
				let saved = false;
				await runAction("save", async () => {
					if (scope === "future") {
						await saveItemThisAndFuture(pending.form);
					} else {
						await saveItemDetailChanges(pending.form);
					}
					trackEvent("item_updated", { source: "drawer" });
					saved = true;
				});
				pending.resolve(saved);
			})();
			return;
		}
		void runAction("dismiss", async () => {
			if (!itemId) return;
			if (scope === "future") {
				// No undo toast: this-and-future removal deletes the untouched
				// future occurrences outright.
				await deleteThisAndFuture({ itemId });
				trackEvent("item_dismissed", { source: "drawer" });
				onOpenChange(false);
				return;
			}
			await dismissSingleOccurrence();
		});
	};

	const runAction = async (name: string, action: () => Promise<void>) => {
		if (!writeGate.ensureCanWrite(name)) return;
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
			if (!writeGate.handleWriteError(error, name)) {
				setActionError(
					error instanceof Error ? error.message : "Something went wrong.",
				);
			}
		} finally {
			setInflightAction(null);
		}
	};

	const confidencePercent =
		record?.confidenceScore !== undefined
			? Math.round(record.confidenceScore * 100)
			: null;
	const detailMembers = mapHouseholdMembersToDetailOptions(householdMembers);
	const detailTitle =
		record?.title?.trim() ||
		(mode === "candidate" ? "Candidate item details" : "Item details");
	const detailDescription =
		mode === "candidate"
			? "Review and edit the candidate planning item details."
			: "Review and edit the planning item details.";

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
						inflightAction={
							seriesInfoPending ? "seriesInfoPending" : inflightAction
						}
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
							if (seriesInfoPending) return false;
							if (isSeriesOccurrence) {
								// Defer to the scope dialog; resolves once the user
								// picks a scope (or false on cancel/failure).
								return await new Promise<boolean>((resolve) => {
									setPendingScopeAction({ kind: "save", form: draft, resolve });
								});
							}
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
								const candidateId = candidate._id;
								await dismissCandidate({ candidateId });
								trackEvent("inbox_candidate_dismissed", {
									itemType: candidate.itemType,
								});
								onOpenChange(false);
								showUndoToast({
									message: "Candidate dismissed",
									onUndo: async () => {
										await restoreCandidate({ candidateId });
									},
								});
							})
						}
						onDismissItem={() => {
							if (seriesInfoPending) return;
							if (isSeriesOccurrence) {
								setPendingScopeAction({ kind: "dismiss" });
								return;
							}
							void runAction("dismiss", async () => {
								await dismissSingleOccurrence();
							});
						}}
						onMarkDone={() =>
							void runAction("markDone", async () => {
								if (!itemId) return;
								const priorStatus = item?.status === "new" ? "new" : "active";
								await setItemStatus({ itemId, status: "done" });
								trackEvent("inbox_item_status_changed", {
									source: "drawer",
									status: "done",
								});
								onOpenChange(false);
								showUndoToast({
									message: "Marked done",
									onUndo: async () => {
										await setItemStatus({ itemId, status: priorStatus });
									},
								});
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
					<EditScopeDialog
						open={pendingScopeAction !== null}
						action={pendingScopeAction?.kind === "dismiss" ? "dismiss" : "save"}
						seriesLabel={seriesInfo?.label ?? "repeats"}
						onSelect={handleScopeSelect}
						onCancel={handleScopeCancel}
					/>
				</>
			) : (
				<>
					<SheetTitle className="sr-only">New item</SheetTitle>
					<SheetDescription className="sr-only">
						Create a planning item for your household, by describing it in plain
						language or filling in the form.
					</SheetDescription>
					{householdId ? (
						<QuickCreateCreateBody
							householdId={householdId}
							source={source}
							initialForm={record ? createFormState(record) : EMPTY_FORM}
							onClose={() => onOpenChange(false)}
						/>
					) : null}
				</>
			)}
			<BillingWritePromptDialog
				prompt={writeGate.prompt}
				onClose={writeGate.closePrompt}
				onCta={writeGate.openBilling}
			/>
		</SheetContent>
	);
};
