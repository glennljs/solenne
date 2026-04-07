import { api } from "@convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import {
	Sheet,
	SheetBody,
	SheetClose,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { PlanningItemDrawerBody } from "./PlanningItemDrawerBody";
import { PlanningItemDrawerFooter } from "./PlanningItemDrawerFooter";
import {
	createRecordFromCandidate,
	createRecordFromDraft,
	createRecordFromItem,
	parseInputValue,
	type ItemDrawerData,
	type PlanningItemDrawerProps,
} from "./planningItemDrawerShared";
import { usePlanningItemDrawerDraft } from "./usePlanningItemDrawerDraft";

export const PlanningItemDrawer = ({
	mode,
	open,
	onOpenChange,
	candidate = null,
	itemId = null,
	householdId,
	initialValues,
}: PlanningItemDrawerProps) => {
	const item = useQuery(
		api.items.getById,
		mode === "item" && itemId ? { itemId } : "skip",
	) as ItemDrawerData | null | undefined;
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const flagCandidate = useMutation(api.ingestion.flagCandidate);
	const createItem = useMutation(api.items.create);
	const updateItem = useMutation(api.items.update);
	const dismissItem = useMutation(api.items.dismiss);

	const [actionError, setActionError] = useState<string | null>(null);
	const [flagCategory, setFlagCategory] = useState<string | null>(null);
	const [flagComment, setFlagComment] = useState("");
	const [showFlagForm, setShowFlagForm] = useState(false);
	const [inflightAction, setInflightAction] = useState<string | null>(null);
	const [saveMessage, setSaveMessage] = useState<string | null>(null);

	const record = useMemo(() => {
		if (mode === "create") return createRecordFromDraft(initialValues);
		if (candidate) return createRecordFromCandidate(candidate);
		return createRecordFromItem(item);
	}, [candidate, initialValues, item, mode]);
	const recordIdentity = useMemo(() => {
		if (mode === "create") {
			return `create:${JSON.stringify(initialValues ?? null)}`;
		}
		if (mode === "candidate") {
			return candidate ? `candidate:${candidate._id}` : null;
		}
		return itemId ? `item:${itemId}` : null;
	}, [candidate, initialValues, itemId, mode]);
	const { form, isDirty, updateField, handleAllDayChange, markSaved } =
		usePlanningItemDrawerDraft({
			open,
			record,
			recordIdentity,
		});

	useEffect(() => {
		setActionError(null);
		setSaveMessage(null);
		setInflightAction(null);
		setShowFlagForm(false);
		setFlagCategory(null);
		setFlagComment("");
	}, [open, recordIdentity]);

	useEffect(() => {
		if (mode === "item" && open && itemId && item === null) {
			onOpenChange(false);
		}
	}, [item, itemId, mode, onOpenChange, open]);

	const handleOpenChange = (next: boolean) => {
		onOpenChange(next);
	};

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

	const saveCandidateChanges = async () => {
		if (!candidate) return false;
		const payload = buildPayload();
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
		markSaved();
		return true;
	};

	const saveItemChanges = async () => {
		if (!itemId) return false;
		const payload = buildPayload();
		await updateItem({
			itemId,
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

	if (
		(mode === "candidate" && candidate === null) ||
		(mode === "item" && itemId === null) ||
		(mode === "create" && householdId === undefined)
	) {
		return null;
	}

	const drawerTitle = mode === "create" ? "New item" : record?.title ?? "Loading item";
	const drawerDescription =
		mode === "candidate"
			? "Review, refine, and approve this extracted item."
			: mode === "item"
				? "Edit or dismiss this planning item."
				: "Create a planning item for your household.";

	return (
		<Sheet open={open} onOpenChange={handleOpenChange}>
			<SheetContent>
				<SheetHeader>
					<div className="flex items-center justify-between gap-4">
						<div className="pr-8">
							<SheetTitle className="font-headline text-[22px] leading-snug text-[var(--on-surface)]">
								{drawerTitle}
							</SheetTitle>
							<p className="mt-2 text-sm text-[var(--on-surface-variant)]">
								{drawerDescription}
							</p>
						</div>
						<SheetClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="18"
								height="18"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<title>Close</title>
								<path d="M18 6 6 18" />
								<path d="m6 6 12 12" />
							</svg>
							<span className="sr-only">Close</span>
						</SheetClose>
					</div>
				</SheetHeader>

				<SheetBody>
					<PlanningItemDrawerBody
						mode={mode}
						item={item}
						record={record}
						form={form}
						confidencePercent={confidencePercent}
						actionError={actionError}
						saveMessage={saveMessage}
						showFlagForm={showFlagForm}
						flagCategory={flagCategory}
						flagComment={flagComment}
						inflightAction={inflightAction}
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
						onFlagCategoryChange={(value) => {
							setFlagCategory((current) => (current === value ? null : value));
						}}
						onFlagCommentChange={setFlagComment}
						onShowFlagFormChange={setShowFlagForm}
						onFlagSubmit={() =>
							runAction("flag", async () => {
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
				</SheetBody>

				<SheetFooter className="flex-col">
					<PlanningItemDrawerFooter
						mode={mode}
						recordReady={Boolean(record)}
						hasItemId={Boolean(itemId)}
						hasCandidate={Boolean(candidate)}
						inflightAction={inflightAction}
						showFlagForm={showFlagForm}
						onShowFlagFormChange={setShowFlagForm}
						onSave={() => {
							if (mode === "candidate") {
								void runAction("save", async () => {
									await saveCandidateChanges();
									setSaveMessage("Changes saved.");
								});
								return;
							}
							void runAction("save", async () => {
								await saveItemChanges();
								onOpenChange(false);
							});
						}}
						onApprove={() =>
							void runAction("approve", async () => {
								if (!candidate) return;
								if (isDirty) {
									await saveCandidateChanges();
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
						onCreateItem={() =>
							void runAction("create", async () => {
								await createManualItem();
								onOpenChange(false);
							})
						}
					/>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
};
