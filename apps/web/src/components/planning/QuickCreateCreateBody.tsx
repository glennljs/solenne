import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { BillingWriteBlockReason } from "@solenne/constants";
import { useAction, useMutation } from "convex/react";
import { AlertTriangle, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { AIShimmerText } from "@/components/AIShimmerText";
import { BillingWritePromptDialog } from "@/components/billing/BillingWritePromptDialog";
import { usePlanningWriteGate } from "@/components/billing/usePlanningWriteGate";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { log } from "@/lib/logger";
import { PlanningItemDetailHeader } from "./PlanningItemDetailHeader";
import { mapHouseholdMembersToDetailOptions } from "./PlanningItemDetailPanel";
import { PlanningItemDetailTitleField } from "./PlanningItemDetailTitleField";
import { PlanningItemFormFields } from "./PlanningItemFormFields";
import {
	buildEditablePlanningPayload,
	focusPlanningValidationField,
	getPlanningFormValidationError,
	type PlanningFormState,
	type PlanningItemDrawerProps,
} from "./planningItemDrawerShared";
import { QuickCreateDraftList } from "./QuickCreateDraftList";
import {
	buildCreateFromAssistantArgs,
	buildEditedQuickCreateDraft,
	draftToEditablePlanningPayload,
	draftToFormState,
	type QuickCreateDraft,
} from "./quickCreateShared";
import { usePlanningItemDrawerDraft } from "./usePlanningItemDrawerDraft";

// Discriminated result of `quickcreate.parse`, narrowed locally so the branches
// read clearly. Structurally matches the generated action return type.
type ParseResult =
	| {
			status: "ok";
			drafts: QuickCreateDraft[];
			needsClarification: string | null;
	  }
	| {
			status: "capped";
			meter: { remainingUnits: number | "unlimited" };
			reason: BillingWriteBlockReason | "usage_limit";
	  }
	| { status: "error"; code: string };

const CAPTURE_LABEL_CLASS =
	"mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sage";

interface QuickCreateCreateBodyProps {
	householdId: Id<"households">;
	source: NonNullable<PlanningItemDrawerProps["source"]>;
	// Seed form state (e.g. a calendar day's pre-selected date). The manual form
	// starts from this; a parsed draft replaces it via reset().
	initialForm: PlanningFormState;
	onClose: () => void;
}

// Create-mode body of the planning drawer: a natural-language capture box on top
// (PRD §9.2) that parses into editable drafts, with the always-available manual
// form beneath an "— or —" divider. One draft drops into the form; 2+ drafts show
// a stacked list with "Add all". Anything that originates from a parsed draft is
// persisted via items.createFromAssistant (createdVia:"nlQuickCreate"); a purely
// manual entry uses items.create.
export const QuickCreateCreateBody = ({
	householdId,
	source,
	initialForm,
	onClose,
}: QuickCreateCreateBodyProps) => {
	const parse = useAction(api.quickcreate.parse);
	const createItem = useMutation(api.items.create);
	const createFromAssistant = useMutation(api.items.createFromAssistant);
	const householdMembers = useQuery(api.household_members.getMembersWithUsers, {
		householdId,
	});
	const writeGate = usePlanningWriteGate(householdId);

	const { form, updateField, updateTimingMode, handleAllDayChange, reset } =
		usePlanningItemDrawerDraft({ initialForm });

	const [text, setText] = useState("");
	const [parsing, setParsing] = useState(false);
	const [parseResult, setParseResult] = useState<ParseResult | null>(null);
	// 2+ drafts → list view; null/0/1 → form view.
	const [drafts, setDrafts] = useState<QuickCreateDraft[]>([]);
	const [createdIndices, setCreatedIndices] = useState<Set<number>>(new Set());
	// The draft currently backing the form (if any) — drives createFromAssistant.
	const [appliedDraft, setAppliedDraft] = useState<QuickCreateDraft | null>(
		null,
	);
	const [editingDraftIndex, setEditingDraftIndex] = useState<number | null>(
		null,
	);

	const [actionError, setActionError] = useState<string | null>(null);
	const [inflight, setInflight] = useState<string | null>(null);
	const [showCreateErrors, setShowCreateErrors] = useState(false);

	const isEditingDraft = editingDraftIndex !== null;
	const listView = drafts.length >= 2 && !isEditingDraft;
	const activeHouseholdMembers = (householdMembers ?? []).filter(
		({ member }) => member.status === "active",
	);
	const soleMemberUserId =
		activeHouseholdMembers.length === 1
			? activeHouseholdMembers[0]!.member.userId
			: null;
	const detailMembers = mapHouseholdMembersToDetailOptions(
		activeHouseholdMembers,
	);
	const capped = parseResult?.status === "capped";
	const [assigneeWasExplicitlyCleared, setAssigneeWasExplicitlyCleared] =
		useState(false);

	useEffect(() => {
		if (!soleMemberUserId || form.ownerUserId || assigneeWasExplicitlyCleared) {
			return;
		}
		updateField("ownerUserId", soleMemberUserId);
	}, [
		assigneeWasExplicitlyCleared,
		form.ownerUserId,
		soleMemberUserId,
		updateField,
	]);

	const resetMessages = () => {
		setActionError(null);
	};

	const updateCreateField = <K extends keyof PlanningFormState>(
		key: K,
		value: PlanningFormState[K],
	) => {
		if (key === "ownerUserId") {
			setAssigneeWasExplicitlyCleared(value === "");
		}
		updateField(key, value);
	};

	const handleParse = async () => {
		const trimmed = text.trim();
		if (!trimmed || parsing) return;
		if (!writeGate.ensureCanWrite("ai_quick_create")) return;
		setParsing(true);
		setActionError(null);
		try {
			const res = (await parse({
				householdId,
				text: trimmed,
				requestId: crypto.randomUUID(),
			})) as ParseResult;
			setParseResult(res);
			if (res.status === "capped" && res.reason !== "usage_limit") {
				writeGate.showPrompt(res.reason, "ai_quick_create");
			}
			if (res.status === "ok") {
				setCreatedIndices(new Set());
				if (res.drafts.length === 1) {
					applyDraftToForm(res.drafts[0]);
					setDrafts([]);
					setEditingDraftIndex(null);
				} else {
					setDrafts(res.drafts);
					setAppliedDraft(null);
					setEditingDraftIndex(null);
				}
			} else {
				setDrafts([]);
				setAppliedDraft(null);
				setEditingDraftIndex(null);
			}
		} catch (error) {
			log.error("Quick-create parse failed", {
				source,
				error: error instanceof Error ? error.message : String(error),
			});
			setParseResult({ status: "error", code: "provider_failed" });
			setDrafts([]);
			setAppliedDraft(null);
			setEditingDraftIndex(null);
		} finally {
			setParsing(false);
		}
	};

	const applyDraftToForm = (draft: QuickCreateDraft) => {
		reset(draftToFormState(draft));
		setAppliedDraft(draft);
		setAssigneeWasExplicitlyCleared(false);
		setShowCreateErrors(false);
		resetMessages();
	};

	const handleEditDraft = (index: number) => {
		applyDraftToForm(drafts[index]);
		setEditingDraftIndex(index);
	};

	const handleBackToDrafts = () => {
		if (editingDraftIndex === null || appliedDraft === null) return;
		const validationError = getPlanningFormValidationError(form);
		if (validationError) {
			setShowCreateErrors(true);
			focusPlanningValidationField(validationError.field);
			return;
		}
		const payload = buildEditablePlanningPayload(form);
		const nextDraft = buildEditedQuickCreateDraft(payload, appliedDraft);
		setDrafts((current) =>
			current.map((draft, index) =>
				index === editingDraftIndex ? nextDraft : draft,
			),
		);
		setAppliedDraft(null);
		setEditingDraftIndex(null);
		setShowCreateErrors(false);
		resetMessages();
	};

	const runCreate = async (name: string, action: () => Promise<void>) => {
		setInflight(name);
		setActionError(null);
		try {
			await action();
		} catch (error) {
			log.error("Quick-create action failed", {
				action: name,
				source,
				error: error instanceof Error ? error.message : String(error),
			});
			if (!writeGate.handleWriteError(error, name)) {
				setActionError(
					error instanceof Error ? error.message : "Something went wrong.",
				);
			}
		} finally {
			setInflight(null);
		}
	};

	const handleCreate = () => {
		if (!writeGate.ensureCanWrite("manual_create")) return;
		const validationError = getPlanningFormValidationError(form);
		if (validationError) {
			setShowCreateErrors(true);
			focusPlanningValidationField(validationError.field);
			return;
		}
		const payload = buildEditablePlanningPayload(form);
		const allowUnassigned = Boolean(
			soleMemberUserId &&
				form.ownerUserId === "" &&
				assigneeWasExplicitlyCleared,
		);
		void runCreate("create", async () => {
			if (appliedDraft) {
				await createFromAssistant({
					householdId,
					...buildCreateFromAssistantArgs(payload, appliedDraft),
					allowUnassigned,
				});
				trackEvent("item_created", { source });
			} else {
				await createItem({
					householdId,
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
					recurrence: payload.recurrence ?? undefined,
					allowUnassigned,
				});
				trackEvent("item_created", { source });
			}
			onClose();
		});
	};

	const handleAddAll = () => {
		void runCreate("addAll", async () => {
			const created = new Set(createdIndices);
			for (let index = 0; index < drafts.length; index += 1) {
				if (created.has(index)) continue;
				const draft = drafts[index];
				await createFromAssistant({
					householdId,
					...buildCreateFromAssistantArgs(
						draftToEditablePlanningPayload(draft),
						draft,
					),
					allowUnassigned: Boolean(
						soleMemberUserId && draft.ownerUserId === null,
					),
				});
				trackEvent("item_created", { source });
				created.add(index);
				setCreatedIndices(new Set(created));
			}
			onClose();
		});
	};

	const validationError = showCreateErrors
		? getPlanningFormValidationError(form)
		: null;
	const parseButtonClassName = [
		"mt-2 inline-flex items-center gap-1.5 rounded-lg border-none bg-sage px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-sage-dark",
		parsing
			? "cursor-progress shadow-sm ring-2 ring-white/35 disabled:opacity-100"
			: "disabled:cursor-not-allowed disabled:opacity-50",
	].join(" ");

	return (
		<>
			<PlanningItemDetailHeader itemType={form.itemType} onClose={onClose} />
			<div className="flex-1 overflow-y-auto">
				<div className="flex flex-col gap-6 px-5 pb-6 pt-5">
					<section>
						<label
							htmlFor="quick-create-capture"
							className={CAPTURE_LABEL_CLASS}
						>
							<Sparkles className="h-3 w-3" />
							Describe it
						</label>
						<textarea
							id="quick-create-capture"
							value={text}
							onChange={(event) => setText(event.target.value)}
							placeholder={'Describe it — "pay school fees Friday"'}
							rows={2}
							className="w-full resize-none rounded-lg border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors placeholder:text-stone focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
						/>
						<button
							type="button"
							onClick={handleParse}
							disabled={parsing || capped || text.trim().length === 0}
							className={parseButtonClassName}
						>
							<Sparkles className="h-3.5 w-3.5" />
							{parsing ? (
								<AIShimmerText tone="inverse">Reading…</AIShimmerText>
							) : (
								"Create from text"
							)}
						</button>

						{capped && parseResult?.status === "capped" ? (
							<p className="mt-2 text-sm text-espresso-75">
								You've used your AI quota for now
								{parseResult.meter.remainingUnits === "unlimited"
									? ""
									: ` (${parseResult.meter.remainingUnits} left)`}
								. You can still add items manually below.
							</p>
						) : null}
						{parseResult?.status === "error" ? (
							<p className="mt-2 flex items-center gap-1.5 text-sm text-type-deadline">
								<AlertTriangle className="h-3.5 w-3.5" />
								Couldn't read that. Try again, or fill in the form below.
							</p>
						) : null}
						{parseResult?.status === "ok" && parseResult.needsClarification ? (
							<p className="mt-2 text-sm text-espresso-75">
								{parseResult.needsClarification}
							</p>
						) : null}
					</section>

					{listView ? (
						<QuickCreateDraftList
							drafts={drafts}
							busy={inflight !== null}
							createdIndices={createdIndices}
							onEditDraft={handleEditDraft}
							onAddAll={handleAddAll}
						/>
					) : (
						<>
							{appliedDraft ? null : (
								<div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-espresso-50">
									<div className="h-px flex-1 bg-oat-light" />
									or
									<div className="h-px flex-1 bg-oat-light" />
								</div>
							)}

							{appliedDraft?.requiresReview ? (
								<div className="flex items-start gap-2 rounded-lg border border-type-deadline/30 bg-type-deadline/5 px-3 py-2 text-xs text-type-deadline">
									<AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
									<span>
										Double-check the highlighted details before adding
										{appliedDraft.ambiguousTimingText
											? ` — "${appliedDraft.ambiguousTimingText}" was unclear`
											: ""}
										.
									</span>
								</div>
							) : null}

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
								householdMembers={detailMembers}
								onFieldChange={updateCreateField}
								onAllDayChange={handleAllDayChange}
								onTimingModeChange={updateTimingMode}
								onInteraction={resetMessages}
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
						</>
					)}
				</div>
			</div>

			{listView ? null : (
				<div className="shrink-0 border-t border-oat-light bg-surface px-5 py-4">
					<div className="flex flex-col gap-3">
						{validationError ? (
							<p role="alert" className="m-0 text-sm text-type-deadline">
								{validationError.message}
							</p>
						) : null}
						{actionError ? (
							<p role="alert" className="m-0 text-sm text-type-deadline">
								{actionError}
							</p>
						) : null}
						<button
							type="button"
							onClick={isEditingDraft ? handleBackToDrafts : handleCreate}
							disabled={inflight !== null}
							className="w-full rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
						>
							{isEditingDraft
								? "Back to drafts"
								: inflight === "create"
									? "Creating…"
									: "Create item"}
						</button>
					</div>
				</div>
			)}
			<BillingWritePromptDialog
				prompt={writeGate.prompt}
				onClose={writeGate.closePrompt}
				onCta={writeGate.openBilling}
			/>
		</>
	);
};
