import {
	buildCreateFromAssistantArgs,
	buildEditablePlanningPayload,
	buildEditedQuickCreateDraft,
	draftToEditablePlanningPayload,
	formatInputValue,
	formStatesMatch,
	type PlanningTimingMode,
	parseInputValue,
	setPlanningTimingMode,
} from "@solenne/planning";
import { useAction, useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { KeyboardController } from "react-native-keyboard-controller";
import { useApprovalPaywallGate } from "@/billing/useApprovalPaywallGate";
import { usePlanningWriteGate } from "@/billing/usePlanningWriteGate";
import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";
import { showUndoToast } from "@/lib/undoToast";
import type { TaskHousehold, TaskMembers } from "./TaskEditorTypes";
import type {
	MobilePlanningFormState,
	QuickCreateDraftValue,
	QuickCreateParseResult,
	TaskItemDetail,
	TaskMessageContext,
	TaskRequest,
} from "./TaskSession";
import {
	createFormFromQuickCreateDraft,
	ensurePickerDefaultValues,
} from "./TaskSession";
import { consumeTaskResolver } from "./taskRouteResolvers";
import { useMobileRatingPrompt } from "./useMobileRatingPrompt";

type UseTaskEditorStateProps = {
	onClose: () => void;
	request: TaskRequest;
	initialForm: MobilePlanningFormState;
	household: TaskHousehold;
	members: TaskMembers;
	itemDetail?: TaskItemDetail | null;
};

type ItemStatusChange = "active" | "done";

export const useTaskEditorState = ({
	onClose,
	request,
	initialForm,
	household,
	members,
	itemDetail,
}: UseTaskEditorStateProps) => {
	const router = useRouter();
	const createItem = useMutation(api.items.create);
	const createFromAssistant = useMutation(api.items.createFromAssistant);
	const parseQuickCreate = useAction(api.quickcreate.parse);
	const updateItem = useMutation(api.items.update);
	const dismissItem = useMutation(api.items.dismiss);
	const restoreItem = useMutation(api.items.restore);
	const setItemStatus = useMutation(api.items.setStatus);
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const restoreCandidate = useMutation(api.ingestion.restoreCandidate);
	const flagCandidate = useMutation(api.ingestion.flagCandidate);
	const updateThisAndFuture = useMutation(api.item_series.updateThisAndFuture);
	const deleteThisAndFuture = useMutation(api.item_series.deleteThisAndFuture);
	const seriesInfo = useQuery(
		api.item_series.getForItem,
		request.mode === "item" ? { itemId: request.itemId } : "skip",
	);
	const maybeRequestReview = useMobileRatingPrompt();
	const { ensureCanWrite, handleWriteError } = usePlanningWriteGate();
	const { runApproval } = useApprovalPaywallGate();

	const [form, setForm] = useState<MobilePlanningFormState>(() => initialForm);
	const [baselineForm, setBaselineForm] = useState<MobilePlanningFormState>(
		() => initialForm,
	);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [saveMessage, setSaveMessage] = useState<string | null>(null);
	const [showFlagForm, setShowFlagForm] = useState(false);
	const [flagCategory, setFlagCategory] = useState<string | null>(null);
	const [flagComment, setFlagComment] = useState("");

	// Natural-language quick-create (create mode only). Mirrors web's
	// QuickCreateCreateBody: parse free text → 1 draft fills the form, 2+ drafts
	// show a list. Drafts persist via items.createFromAssistant so provenance and
	// review flags are recorded; a purely manual entry still uses items.create.
	const [captureText, setCaptureText] = useState("");
	const [isParsing, setIsParsing] = useState(false);
	const [parseResult, setParseResult] = useState<QuickCreateParseResult | null>(
		null,
	);
	const [drafts, setDrafts] = useState<QuickCreateDraftValue[]>([]);
	const [appliedDraft, setAppliedDraft] =
		useState<QuickCreateDraftValue | null>(null);
	const [createdIndices, setCreatedIndices] = useState<ReadonlySet<number>>(
		new Set(),
	);
	const [editingDraftIndex, setEditingDraftIndex] = useState<number | null>(
		null,
	);
	const [assigneeWasExplicitlyCleared, setAssigneeWasExplicitlyCleared] =
		useState(false);

	const isEditingDraft = editingDraftIndex !== null;
	const listView =
		request.mode === "create" && drafts.length >= 2 && !isEditingDraft;
	const captureDisabled = parseResult?.status === "capped";
	const activeMembers = (members ?? []).filter(
		({ member }) => member.status === "active",
	);
	const soleMemberUserId =
		activeMembers.length === 1 ? activeMembers[0]!.member.userId : null;

	const hasChanges = !formStatesMatch(form, baselineForm);
	// Occurrences of an active series route saves/dismissals through the
	// "just this / this and future" scope prompt.
	const isSeriesOccurrence =
		request.mode === "item" && !!seriesInfo && seriesInfo.status === "active";
	// The item doc says it belongs to a series but getForItem hasn't resolved
	// yet: hold save/dismiss so the scope prompt (and the recurrence prefill)
	// can't be skipped by a fast tap.
	const seriesInfoPending =
		request.mode === "item" &&
		itemDetail?.seriesId !== undefined &&
		seriesInfo === undefined;

	// Prefill the recurrence fields once the series rule loads (getForItem is a
	// separate query, so the form seeds before it resolves). Only the recurrence
	// fields are merged, so in-flight edits to other fields are preserved; the
	// baseline gets the same merge so the prefill doesn't read as dirty.
	const seriesKey = seriesInfo
		? `${seriesInfo.seriesId}:${seriesInfo.label}:${seriesInfo.untilDate ?? ""}:${seriesInfo.count ?? ""}`
		: null;
	// biome-ignore lint/correctness/useExhaustiveDependencies: seriesKey covers the seriesInfo fields the effect reads
	useEffect(() => {
		if (request.mode !== "item" || !seriesInfo) return;
		const recurrenceFields = {
			recurrenceFrequency: seriesInfo.frequency,
			recurrenceInterval:
				seriesInfo.interval !== 1 ? String(seriesInfo.interval) : "",
			recurrenceWeekdays: seriesInfo.byWeekdays ?? [],
			recurrenceEndMode:
				seriesInfo.untilDate !== null
					? ("onDate" as const)
					: seriesInfo.count !== null
						? ("afterCount" as const)
						: ("never" as const),
			recurrenceUntil: seriesInfo.untilDate ?? "",
			recurrenceCount:
				seriesInfo.count !== null ? String(seriesInfo.count) : "",
		};
		setForm((current) => ({ ...current, ...recurrenceFields }));
		setBaselineForm((current) => ({ ...current, ...recurrenceFields }));
	}, [request.mode, seriesKey]);

	useEffect(() => {
		if (
			request.mode !== "create" ||
			!soleMemberUserId ||
			form.ownerUserId ||
			assigneeWasExplicitlyCleared
		) {
			return;
		}
		setForm((current) => ({ ...current, ownerUserId: soleMemberUserId }));
		setBaselineForm((current) => ({
			...current,
			ownerUserId: soleMemberUserId,
		}));
	}, [
		assigneeWasExplicitlyCleared,
		form.ownerUserId,
		request.mode,
		soleMemberUserId,
	]);

	const resetMessages = () => {
		setError(null);
		setSaveMessage(null);
	};
	const handleActionError = (error: unknown, action: string) => {
		if (handleWriteError(error, action)) return;
		setError(error instanceof Error ? error.message : "Something went wrong.");
	};

	const updateField = <K extends keyof MobilePlanningFormState>(
		key: K,
		value: MobilePlanningFormState[K],
	) => {
		if (key === "ownerUserId") {
			setAssigneeWasExplicitlyCleared(value === "");
		}
		resetMessages();
		setForm((current) => ({ ...current, [key]: value }));
	};

	const handleTimingModeChange = (mode: PlanningTimingMode) => {
		resetMessages();
		setForm((current) =>
			ensurePickerDefaultValues(setPlanningTimingMode(current, mode)),
		);
	};

	const handleAllDayChange = (checked: boolean) => {
		resetMessages();
		setForm((current) => {
			const startAt = parseInputValue(current.startAt, current.allDay);
			const endAt = parseInputValue(current.endAt, current.allDay);
			const dueAt = parseInputValue(current.dueAt, current.allDay);
			return ensurePickerDefaultValues({
				...current,
				allDay: checked,
				startAt: formatInputValue(startAt ?? undefined, checked),
				endAt: formatInputValue(endAt ?? undefined, checked),
				dueAt: formatInputValue(dueAt ?? undefined, checked),
			});
		});
	};

	// Replace the form and reset the dirty baseline so a parsed draft reads as a
	// fresh, editable starting point (matches web's usePlanningItemDrawerDraft.reset).
	const applyForm = (next: MobilePlanningFormState) => {
		setForm(next);
		setBaselineForm(next);
	};

	const applyDraftToForm = (draft: QuickCreateDraftValue) => {
		applyForm(createFormFromQuickCreateDraft(draft));
		setAppliedDraft(draft);
		setAssigneeWasExplicitlyCleared(false);
		resetMessages();
	};

	const handleParse = async () => {
		if (request.mode !== "create" || !household) return;
		if (!ensureCanWrite("ai_quick_create")) return;
		const trimmed = captureText.trim();
		if (!trimmed || isParsing) return;
		setIsParsing(true);
		resetMessages();
		try {
			const result = (await parseQuickCreate({
				householdId: household._id,
				text: trimmed,
				requestId: `qc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
			})) as QuickCreateParseResult;
			setParseResult(result);
			setEditingDraftIndex(null);
			if (result.status === "ok") {
				setCreatedIndices(new Set());
				if (result.drafts.length === 1) {
					applyDraftToForm(result.drafts[0]);
					setDrafts([]);
				} else {
					setDrafts(result.drafts);
					setAppliedDraft(null);
				}
			} else {
				setDrafts([]);
				setAppliedDraft(null);
			}
		} catch {
			setParseResult({ status: "error", code: "provider_failed" });
			setDrafts([]);
			setAppliedDraft(null);
			setEditingDraftIndex(null);
		} finally {
			setIsParsing(false);
		}
	};

	const handleEditDraft = (index: number) => {
		applyDraftToForm(drafts[index]);
		setEditingDraftIndex(index);
	};

	// Fold the edited form back into the draft and return to the list, keeping the
	// draft's provenance/flags (buildEditedQuickCreateDraft) for createFromAssistant.
	const handleBackToDrafts = () => {
		if (editingDraftIndex === null || !appliedDraft) return;
		const payload = buildEditablePlanningPayload(form);
		const nextDraft = buildEditedQuickCreateDraft(payload, appliedDraft);
		setDrafts((current) =>
			current.map((draft, index) =>
				index === editingDraftIndex ? nextDraft : draft,
			),
		);
		setAppliedDraft(null);
		setEditingDraftIndex(null);
		resetMessages();
	};

	const handleAddAll = async () => {
		if (!household || isSaving) return;
		setIsSaving(true);
		resetMessages();
		try {
			const created = new Set(createdIndices);
			for (let index = 0; index < drafts.length; index += 1) {
				if (created.has(index)) continue;
				const draft = drafts[index];
				await createFromAssistant({
					householdId: household._id,
					...buildCreateFromAssistantArgs(
						draftToEditablePlanningPayload(draft),
						draft,
					),
					allowUnassigned: Boolean(
						soleMemberUserId && draft.ownerUserId === null,
					),
				});
				trackEvent("item_created", { source: request.source });
				created.add(index);
				setCreatedIndices(new Set(created));
			}
			hapticSuccess();
			onClose();
		} catch (e) {
			handleActionError(e, "bulk_create");
		} finally {
			setIsSaving(false);
		}
	};

	// Native three-button chooser for series edits; resolves null on cancel.
	const promptSeriesScope = (action: "save" | "dismiss") =>
		new Promise<"occurrence" | "future" | null>((resolve) => {
			Alert.alert(
				action === "save" ? "Save repeating item" : "Remove repeating item",
				`This item repeats (${seriesInfo?.label ?? "repeating"}). Apply to just this occurrence, or to this and all future occurrences?`,
				[
					{
						text: "Just this occurrence",
						onPress: () => resolve("occurrence"),
					},
					{ text: "This and future", onPress: () => resolve("future") },
					{
						text: "Cancel",
						style: "cancel",
						onPress: () => resolve(null),
					},
				],
				{ cancelable: true, onDismiss: () => resolve(null) },
			);
		});

	const handleSave = async () => {
		if (request.mode === "create" && !household) return;
		if (seriesInfoPending) return;

		let seriesScope: "occurrence" | "future" | null = null;
		if (request.mode === "item" && isSeriesOccurrence) {
			seriesScope = await promptSeriesScope("save");
			if (seriesScope === null) return;
		}

		// Drop the keyboard as the save starts — in-place edits (item/candidate) keep
		// the form mounted, so the "Changes saved" state is visible without it.
		void KeyboardController.dismiss();

		try {
			const payload = buildEditablePlanningPayload(form);
			const allowUnassigned = Boolean(
				soleMemberUserId &&
					form.ownerUserId === "" &&
					assigneeWasExplicitlyCleared,
			);
			setIsSaving(true);
			resetMessages();
			if (request.mode === "draftEdit") {
				// Hand the edited draft back to the Ask proposal card; it confirms the
				// proposal with this as editedPayload (no direct Convex write here).
				consumeTaskResolver(request.resolverId)?.(
					buildEditedQuickCreateDraft(payload, request.draft),
				);
				hapticSuccess();
				onClose();
			} else if (request.mode === "item") {
				if (seriesScope === "future") {
					await updateThisAndFuture({
						itemId: request.itemId,
						type: payload.type,
						title: payload.title,
						actionability: payload.actionability,
						summary: payload.summary,
						location: payload.location,
						ownerUserId: payload.ownerUserId,
						kidId: payload.kidId,
						allDay: payload.allDay,
						startAt: payload.startAt,
						endAt: payload.endAt,
						dueAt: payload.dueAt,
						recurrence: payload.recurrence,
					});
				} else {
					await updateItem({
						itemId: request.itemId,
						type: payload.type,
						title: payload.title,
						actionability: payload.actionability,
						summary: payload.summary,
						location: payload.location,
						ownerUserId: payload.ownerUserId,
						kidId: payload.kidId,
						allDay: payload.allDay,
						startAt: payload.startAt,
						endAt: payload.endAt,
						dueAt: payload.dueAt,
					});
				}
				trackEvent("item_updated", { source: "drawer" });
				hapticSuccess();
				setBaselineForm(form);
				setSaveMessage("Changes saved.");
			} else if (request.mode === "candidate") {
				await updateCandidate({
					candidateId: request.candidate._id,
					itemType: payload.type,
					title: payload.title,
					actionability: payload.actionability,
					summary: payload.summary,
					location: payload.location,
					kidId: payload.kidId,
					allDay: payload.allDay,
					startAt: payload.startAt,
					endAt: payload.endAt,
					dueAt: payload.dueAt,
				});
				trackEvent("item_updated", { source: "drawer" });
				hapticSuccess();
				setBaselineForm(form);
				setSaveMessage("Changes saved.");
			} else if (household) {
				if (appliedDraft) {
					// Originated from a parsed NL draft: keep provenance + review flags
					// (createdVia "nlQuickCreate") while honoring any manual edits.
					await createFromAssistant({
						householdId: household._id,
						...buildCreateFromAssistantArgs(payload, appliedDraft),
						allowUnassigned,
					});
				} else {
					await createItem({
						householdId: household._id,
						type: payload.type,
						title: payload.title,
						actionability: payload.actionability,
						summary: payload.summary,
						location: payload.location,
						ownerUserId: payload.ownerUserId,
						kidId: payload.kidId,
						allDay: payload.allDay,
						startAt: payload.startAt,
						endAt: payload.endAt,
						dueAt: payload.dueAt,
						recurrence: payload.recurrence,
						allowUnassigned,
					});
				}
				trackEvent("item_created", { source: request.source });
				hapticSuccess();
				onClose();
			}
		} catch (e) {
			handleActionError(
				e,
				request.mode === "create" ? "manual_create" : "save",
			);
		} finally {
			setIsSaving(false);
		}
	};

	const handleApproveCandidate = async () => {
		if (request.mode !== "candidate") return;

		try {
			const payload = buildEditablePlanningPayload(form);
			setIsSaving(true);
			resetMessages();
			// The edit + approval pair runs through the approval paywall gate: for a
			// never-trialed owner a billing rejection presents the trial paywall and
			// retries the whole sequence once after purchase.
			const outcome = await runApproval(async () => {
				await updateCandidate({
					candidateId: request.candidate._id,
					itemType: payload.type,
					title: payload.title,
					actionability: payload.actionability,
					summary: payload.summary,
					location: payload.location,
					kidId: payload.kidId,
					allDay: payload.allDay,
					startAt: payload.startAt,
					endAt: payload.endAt,
					dueAt: payload.dueAt,
				});
				await approveCandidate({ candidateId: request.candidate._id });
			}, "approve_candidate");
			if (outcome !== "completed") return;
			trackEvent("inbox_candidate_approved", {
				itemType: payload.type,
			});
			hapticSuccess();
			void maybeRequestReview();
			onClose();
		} catch (e) {
			handleActionError(e, "approve_candidate");
		} finally {
			setIsSaving(false);
		}
	};

	const handleDismissCandidate = async () => {
		if (request.mode !== "candidate") return;

		try {
			setIsSaving(true);
			resetMessages();
			const candidateId = request.candidate._id;
			await dismissCandidate({ candidateId });
			trackEvent("inbox_candidate_dismissed", {
				itemType: request.candidate.itemType,
			});
			hapticWarning();
			onClose();
			showUndoToast({
				message: "Candidate dismissed",
				onUndo: async () => {
					await restoreCandidate({ candidateId });
				},
			});
		} catch (e) {
			handleActionError(e, "dismiss_candidate");
		} finally {
			setIsSaving(false);
		}
	};

	const handleFlagCategoryChange = (category: string) => {
		resetMessages();
		setFlagCategory((current) => (current === category ? null : category));
	};

	const handleFlagCommentChange = (comment: string) => {
		resetMessages();
		setFlagComment(comment);
	};

	const handleFlagCandidate = async () => {
		if (request.mode !== "candidate") return;

		try {
			setIsSaving(true);
			resetMessages();
			await flagCandidate({
				candidateId: request.candidate._id,
				category: flagCategory ?? undefined,
				comment: flagComment.trim() || undefined,
			});
			trackEvent("item_flagged", { source: "drawer" });
			hapticWarning();
			onClose();
		} catch (e) {
			handleActionError(e, "flag_candidate");
		} finally {
			setIsSaving(false);
		}
	};

	const handleDismissItem = async () => {
		if (request.mode !== "item") return;
		if (seriesInfoPending) return;

		if (isSeriesOccurrence) {
			const scope = await promptSeriesScope("dismiss");
			if (scope === null) return;
			if (scope === "future") {
				try {
					setIsSaving(true);
					resetMessages();
					// No undo toast: this-and-future removal deletes the untouched
					// future occurrences outright.
					await deleteThisAndFuture({ itemId: request.itemId });
					trackEvent("item_dismissed", { source: "drawer" });
					hapticWarning();
					onClose();
				} catch (e) {
					handleActionError(e, "dismiss_item_series");
				} finally {
					setIsSaving(false);
				}
				return;
			}
		}

		try {
			setIsSaving(true);
			resetMessages();
			const itemId = request.itemId;
			const priorStatus = itemDetail?.status === "new" ? "new" : "active";
			await dismissItem({ itemId });
			trackEvent("item_dismissed", { source: "drawer" });
			hapticWarning();
			onClose();
			showUndoToast({
				message: "Item dismissed",
				onUndo: async () => {
					await restoreItem({ itemId, status: priorStatus });
				},
			});
		} catch (e) {
			handleActionError(e, "dismiss_item");
		} finally {
			setIsSaving(false);
		}
	};

	const handleStatusChange = async (status: ItemStatusChange) => {
		if (request.mode !== "item") return;

		try {
			setIsSaving(true);
			resetMessages();
			const itemId = request.itemId;
			const priorStatus = itemDetail?.status === "active" ? "active" : "new";
			await setItemStatus({ itemId, status });
			trackEvent("inbox_item_status_changed", {
				source: "drawer",
				status,
			});
			hapticSuccess();
			if (status === "active") {
				setSaveMessage("Item reopened.");
			} else {
				onClose();
				showUndoToast({
					message: "Marked done",
					onUndo: async () => {
						await setItemStatus({ itemId, status: priorStatus });
					},
				});
			}
		} catch (e) {
			handleActionError(e, "change_item_status");
		} finally {
			setIsSaving(false);
		}
	};

	const getMessageContext = (): {
		message: TaskMessageContext;
		evidenceText?: string;
		mode: "candidate" | "item" | "create";
	} => {
		if (request.mode === "candidate") {
			return {
				message: request.candidate.message ?? null,
				evidenceText: request.candidate.evidenceText,
				mode: "candidate",
			};
		}
		if (request.mode === "item") {
			return {
				message: itemDetail?.message ?? null,
				evidenceText: itemDetail?.evidenceText,
				mode: "item",
			};
		}
		return { message: null, mode: "create" };
	};

	const handleViewFullEmail = () => {
		const { message, evidenceText, mode } = getMessageContext();
		if (!message) return;

		trackEvent("candidate_view_full_email_clicked", { mode });
		const params: { messageId: string; from: "inbox"; highlight?: string } = {
			messageId: message._id,
			from: "inbox",
		};
		if (evidenceText) params.highlight = evidenceText;
		// Swap this modal for the email screen so backing out of the email returns to
		// wherever the editor was opened from (not back into the editor).
		router.replace({
			pathname: "/emails/[messageId]",
			params,
		});
	};

	return {
		form,
		hasChanges,
		isSaving,
		error,
		saveMessage,
		showFlagForm,
		flagCategory,
		flagComment,
		captureText,
		isParsing,
		parseResult,
		drafts,
		appliedDraft,
		createdIndices,
		isEditingDraft,
		listView,
		captureDisabled,
		setCaptureText,
		handleParse,
		handleEditDraft,
		handleBackToDrafts,
		handleAddAll,
		setError,
		setShowFlagForm,
		updateField,
		handleTimingModeChange,
		handleAllDayChange,
		handleSave,
		handleApproveCandidate,
		handleDismissCandidate,
		handleFlagCategoryChange,
		handleFlagCommentChange,
		handleFlagCandidate,
		handleDismissItem,
		handleStatusChange,
		handleViewFullEmail,
	};
};
