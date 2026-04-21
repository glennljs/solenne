import { api } from "@convex/_generated/api";
import {
	DatePicker,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@solenne/ui";
import { useMutation } from "convex/react";
import { Calendar, FileText, MapPin, Sparkles, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { getItemTypeChoiceStyles } from "@/lib/itemTypeConfig";
import { PlanningItemDetailHeader } from "./PlanningItemDetailHeader";
import {
	mapHouseholdMembersToDetailOptions,
	type PlanningItemDetailDraft,
	PlanningItemDetailPanel,
} from "./PlanningItemDetailPanel";
import { PlanningItemDetailTitleField } from "./PlanningItemDetailTitleField";
import {
	ACTIONABILITY_OPTIONS,
	type DrawerRecord,
	formatInputValue,
	ITEM_TYPE_OPTIONS,
	type ItemDrawerData,
	type ItemTypeValue,
	type PlanningItemDrawerProps,
	parseInputValue,
} from "./planningItemDrawerShared";
import { usePlanningItemDrawerDraft } from "./usePlanningItemDrawerDraft";

const SECTION_LABEL_CLASS =
	"mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sage";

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
										setActionError(null);
										setSaveMessage(null);
									}}
								/>
							</section>

							<div className="h-px w-full bg-oat-light" />

							<section>
								<span className={SECTION_LABEL_CLASS}>
									<Tag className="h-3 w-3" />
									Type
								</span>
								<div className="flex flex-wrap gap-1.5">
									{ITEM_TYPE_OPTIONS.map((option) => (
										<button
											key={option.value}
											type="button"
											onClick={() => {
												updateField("itemType", option.value as ItemTypeValue);
												setActionError(null);
												setSaveMessage(null);
											}}
											className="cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
											style={getItemTypeChoiceStyles(
												form.itemType === option.value,
												option.value,
											)}
										>
											{option.label}
										</button>
									))}
								</div>
							</section>

							<section>
								<span className={SECTION_LABEL_CLASS}>
									<Sparkles className="h-3 w-3" />
									Category
								</span>
								<div className="flex flex-wrap gap-1.5">
									{ACTIONABILITY_OPTIONS.map((option) => {
										const selected = form.actionability === option.value;
										return (
											<button
												key={option.value}
												type="button"
												onClick={() => {
													updateField("actionability", option.value);
													setActionError(null);
													setSaveMessage(null);
												}}
												className={`cursor-pointer rounded-full border-none px-3 py-1.5 text-xs font-medium transition-colors ${
													selected
														? "bg-sage text-white"
														: "bg-oat-light text-espresso-50 hover:text-espresso"
												}`}
											>
												{option.label}
											</button>
										);
									})}
								</div>
							</section>

							<section>
								<label
									htmlFor="planning-item-start"
									className={SECTION_LABEL_CLASS}
								>
									<Calendar className="h-3 w-3" />
									Start
								</label>
								<div className="flex flex-col gap-2">
									<DatePicker
										id="planning-item-start"
										mode={form.allDay ? "date" : "datetime"}
										value={
											parseInputValue(form.startAt, form.allDay) ?? undefined
										}
										onChange={(value) => {
											updateField(
												"startAt",
												value === undefined
													? ""
													: formatInputValue(value, form.allDay),
											);
											setActionError(null);
											setSaveMessage(null);
										}}
										placeholder={
											form.allDay ? "Pick a date" : "Pick a date and time"
										}
									/>
									<label className="flex cursor-pointer items-center gap-2 text-xs text-espresso-50">
										<input
											type="checkbox"
											checked={form.allDay}
											onChange={(event) => {
												handleAllDayChange(event.target.checked);
												setActionError(null);
												setSaveMessage(null);
											}}
											className="h-3.5 w-3.5 cursor-pointer accent-sage"
										/>
										All-day
									</label>
								</div>
							</section>

							<section>
								<label
									htmlFor="planning-item-end"
									className={SECTION_LABEL_CLASS}
								>
									<Calendar className="h-3 w-3" />
									End
								</label>
								<DatePicker
									id="planning-item-end"
									mode={form.allDay ? "date" : "datetime"}
									value={parseInputValue(form.endAt, form.allDay) ?? undefined}
									onChange={(value) => {
										updateField(
											"endAt",
											value === undefined
												? ""
												: formatInputValue(value, form.allDay),
										);
										setActionError(null);
										setSaveMessage(null);
									}}
									placeholder={
										form.allDay ? "Pick a date" : "Pick a date and time"
									}
								/>
							</section>

							<section>
								<label
									htmlFor="planning-item-due"
									className={SECTION_LABEL_CLASS}
								>
									<Calendar className="h-3 w-3" />
									Due
								</label>
								<DatePicker
									id="planning-item-due"
									mode={form.allDay ? "date" : "datetime"}
									value={parseInputValue(form.dueAt, form.allDay) ?? undefined}
									onChange={(value) => {
										updateField(
											"dueAt",
											value === undefined
												? ""
												: formatInputValue(value, form.allDay),
										);
										setActionError(null);
										setSaveMessage(null);
									}}
									placeholder={
										form.allDay ? "Pick a date" : "Pick a date and time"
									}
								/>
							</section>

							<section>
								<label
									htmlFor="planning-item-location"
									className={SECTION_LABEL_CLASS}
								>
									<MapPin className="h-3 w-3" />
									Location
								</label>
								<input
									id="planning-item-location"
									type="text"
									value={form.location}
									onChange={(event) => {
										updateField("location", event.target.value);
										setActionError(null);
										setSaveMessage(null);
									}}
									placeholder="Add a location..."
									className="w-full rounded-lg border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors placeholder:text-stone focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
								/>
							</section>

							<section>
								<label
									htmlFor="planning-item-summary"
									className={SECTION_LABEL_CLASS}
								>
									<FileText className="h-3 w-3" />
									Notes
								</label>
								<textarea
									id="planning-item-summary"
									value={form.summary}
									onChange={(event) => {
										updateField("summary", event.target.value);
										setActionError(null);
										setSaveMessage(null);
									}}
									placeholder="Add notes or details..."
									rows={3}
									className="w-full resize-none rounded-lg border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors placeholder:text-stone focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
								/>
							</section>

							{actionError ? (
								<p className="m-0 text-sm text-type-deadline">{actionError}</p>
							) : null}
							{saveMessage ? (
								<p className="m-0 text-sm text-sage">{saveMessage}</p>
							) : null}
						</div>
					</div>
					<div className="shrink-0 border-t border-oat-light bg-surface px-5 py-4">
						<button
							type="button"
							onClick={() =>
								void runAction("create", async () => {
									await createManualItem();
									onOpenChange(false);
								})
							}
							disabled={!record || inflightAction !== null}
							className="w-full rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
						>
							{inflightAction === "create" ? "Creating..." : "Create item"}
						</button>
					</div>
				</>
			)}
		</SheetContent>
	);
};
