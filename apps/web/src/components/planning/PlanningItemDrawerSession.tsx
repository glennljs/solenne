import { api } from "@convex/_generated/api";
import {
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@solenne/ui";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import {
	mapHouseholdMembersToDetailOptions,
	type PlanningItemDetailDraft,
	PlanningItemDetailPanel,
} from "./PlanningItemDetailPanel";
import { PlanningItemDrawerBody } from "./PlanningItemDrawerBody";
import { PlanningItemDrawerFooter } from "./PlanningItemDrawerFooter";
import {
	type DrawerRecord,
	type ItemDrawerData,
	type PlanningItemDrawerProps,
	parseInputValue,
} from "./planningItemDrawerShared";
import { usePlanningItemDrawerDraft } from "./usePlanningItemDrawerDraft";

interface PlanningItemDrawerSessionProps {
	mode: PlanningItemDrawerProps["mode"];
	candidate: PlanningItemDrawerProps["candidate"];
	item: ItemDrawerData | null | undefined;
	itemId: PlanningItemDrawerProps["itemId"];
	householdId: PlanningItemDrawerProps["householdId"];
	record: DrawerRecord | null;
	recordIdentity: string;
	open: boolean;
	onOpenChange: PlanningItemDrawerProps["onOpenChange"];
}

export const PlanningItemDrawerSession = ({
	mode,
	candidate,
	item,
	itemId,
	householdId,
	record,
	recordIdentity,
	open,
	onOpenChange,
}: PlanningItemDrawerSessionProps) => {
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const flagCandidate = useMutation(api.ingestion.flagCandidate);
	const createItem = useMutation(api.items.create);
	const updateItem = useMutation(api.items.update);
	const dismissItem = useMutation(api.items.dismiss);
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

	const { form, updateField, handleAllDayChange } = usePlanningItemDrawerDraft({
		record,
		recordIdentity,
	});

	const buildPayload = () => {
		const title = form.title.trim();
		const summary = form.summary.trim();
		const location = form.location.trim();
		const startAt = parseInputValue(form.startAt, form.allDay);
		const endAt = parseInputValue(form.endAt, form.allDay);
		const dueAt = parseInputValue(form.dueAt, form.allDay);

		if (!title) {
			throw new Error("Title is required.");
		}
		if (endAt !== null && startAt === null) {
			throw new Error("End time requires a start time.");
		}
		if (startAt !== null && endAt !== null && endAt < startAt) {
			throw new Error("End time must be after the start time.");
		}

		return {
			title,
			summary: summary || null,
			location: location || null,
			itemType: form.itemType,
			type: form.itemType,
			actionability: form.actionability,
			allDay: form.allDay ? true : null,
			startAt,
			endAt,
			dueAt,
		};
	};

	const saveItemDetailChanges = async (draft: PlanningItemDetailDraft) => {
		if (!itemId || !item) return false;
		const timestamp = draft.primaryAt;
		const allDay = draft.primaryAt !== null && draft.allDay ? true : null;
		const originalStartAt = item.startAt ?? null;
		const originalDueAt = item.dueAt ?? null;
		const duration =
			originalStartAt !== null && item.endAt !== undefined
				? item.endAt - originalStartAt
				: null;

		await updateItem({
			itemId,
			title: draft.title.trim(),
			summary: draft.summary.trim() || null,
			location: item.location ?? null,
			type: draft.type,
			actionability: item.actionability,
			ownerUserId: draft.ownerUserId || null,
			allDay,
			startAt: originalStartAt !== null ? timestamp : originalStartAt,
			endAt:
				originalStartAt !== null && timestamp !== null && duration !== null
					? timestamp + duration
					: originalStartAt !== null
						? null
						: (item.endAt ?? null),
			dueAt: originalStartAt === null ? timestamp : originalDueAt,
		});
		return true;
	};

	const saveCandidateDetailChanges = async (draft: PlanningItemDetailDraft) => {
		if (!candidate) return false;
		const timestamp = draft.primaryAt;
		const allDay = draft.primaryAt !== null && draft.allDay ? true : null;
		const originalStartAt = candidate.startAt ?? null;
		const originalDueAt = candidate.dueAt ?? null;
		const duration =
			originalStartAt !== null && candidate.endAt !== undefined
				? candidate.endAt - originalStartAt
				: null;

		await updateCandidate({
			candidateId: candidate._id,
			title: draft.title.trim(),
			summary: draft.summary.trim() || null,
			location: candidate.location ?? null,
			itemType: draft.type,
			actionability: candidate.actionability,
			allDay,
			startAt: originalStartAt !== null ? timestamp : originalStartAt,
			endAt:
				originalStartAt !== null && timestamp !== null && duration !== null
					? timestamp + duration
					: originalStartAt !== null
						? null
						: (candidate.endAt ?? null),
			dueAt: originalStartAt === null ? timestamp : originalDueAt,
		});
		return true;
	};

	const createManualItem = async () => {
		if (!householdId) return false;
		const payload = buildPayload();
		await createItem({
			householdId,
			title: payload.title,
			summary: payload.summary,
			location: payload.location,
			type: payload.type,
			actionability: payload.actionability,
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
	}, [open]);

	return (
		<SheetContent
			className={
				mode !== "create"
					? "max-w-md gap-0 border-l border-oat bg-surface p-0 shadow-lg"
					: "max-w-md"
			}
			style={
				mode !== "create"
					? {
							width: "100%",
							maxWidth: "28rem",
							padding: 0,
							gap: 0,
							background: "var(--color-surface)",
						}
					: { width: "100%", maxWidth: "28rem" }
			}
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
						onSave={async (draft) => {
							let saved = false;
							await runAction("save", async () => {
								if (mode === "candidate") {
									await saveCandidateDetailChanges(draft);
									setSaveMessage("Changes saved.");
								} else {
									await saveItemDetailChanges(draft);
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
								}
								await approveCandidate({ candidateId: candidate._id });
								onOpenChange(false);
							})
						}
						onDismissCandidate={() =>
							void runAction("dismiss", async () => {
								if (!candidate) return;
								await dismissCandidate({ candidateId: candidate._id });
								onOpenChange(false);
							})
						}
						onDeleteItem={() =>
							void runAction("delete", async () => {
								if (!itemId) return;
								await dismissItem({ itemId });
								onOpenChange(false);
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
								onOpenChange(false);
							})
						}
					/>
				</>
			) : (
				<>
					<SheetHeader className="pr-0">
						<div className="flex items-start justify-between gap-4">
							<div>
								<SheetTitle>New item</SheetTitle>
								<SheetDescription className="mt-2">
									Create a planning item for your household.
								</SheetDescription>
							</div>
							<SheetClose withIcon className="shrink-0" />
						</div>
					</SheetHeader>

					<div className="su-sheet-body">
						<PlanningItemDrawerBody
							record={record}
							form={form}
							confidencePercent={confidencePercent}
							actionError={actionError}
							saveMessage={saveMessage}
							onFieldChange={(key, value) => {
								updateField(key, value);
								setActionError(null);
								setSaveMessage(null);
							}}
							onAllDayChange={(checked) => {
								handleAllDayChange(checked);
								setActionError(null);
								setSaveMessage(null);
							}}
						/>
					</div>

					<div className="su-sheet-footer flex-col">
						<PlanningItemDrawerFooter
							mode={mode}
							recordReady={Boolean(record)}
							hasItemId={Boolean(itemId)}
							hasCandidate={Boolean(candidate)}
							inflightAction={inflightAction}
							showFlagForm={showFlagForm}
							onShowFlagFormChange={setShowFlagForm}
							onSave={() => undefined}
							onApprove={() => undefined}
							onDismissCandidate={() => undefined}
							onDeleteItem={() => undefined}
							onCreateItem={() =>
								void runAction("create", async () => {
									await createManualItem();
									onOpenChange(false);
								})
							}
						/>
					</div>
				</>
			)}
		</SheetContent>
	);
};
