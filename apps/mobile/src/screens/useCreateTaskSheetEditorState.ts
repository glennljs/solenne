import {
	buildEditablePlanningPayload,
	buildEditedQuickCreateDraft,
	formatInputValue,
	formStatesMatch,
	type PlanningTimingMode,
	parseInputValue,
	setPlanningTimingMode,
} from "@solenne/planning";
import { useMutation } from "convex/react";
import { useRouter } from "expo-router";
import { type RefObject, useState } from "react";

import { api } from "@/convex/api";
import type { SheetRef } from "@/design/primitives/Sheet";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";
import type { CreateTaskSheetHousehold } from "./CreateTaskSheetEditorTypes";
import type {
	CreateTaskSheetItemDetail,
	CreateTaskSheetMessageContext,
	CreateTaskSheetRequest,
	MobilePlanningFormState,
} from "./CreateTaskSheetSession";
import { ensurePickerDefaultValues } from "./CreateTaskSheetSession";

type UseCreateTaskSheetEditorStateProps = {
	sheetRef: RefObject<SheetRef | null>;
	request: CreateTaskSheetRequest;
	initialForm: MobilePlanningFormState;
	household: CreateTaskSheetHousehold;
	itemDetail?: CreateTaskSheetItemDetail | null;
};

type ItemStatusChange = "active" | "done";

export const useCreateTaskSheetEditorState = ({
	sheetRef,
	request,
	initialForm,
	household,
	itemDetail,
}: UseCreateTaskSheetEditorStateProps) => {
	const router = useRouter();
	const createItem = useMutation(api.items.create);
	const updateItem = useMutation(api.items.update);
	const dismissItem = useMutation(api.items.dismiss);
	const setItemStatus = useMutation(api.items.setStatus);
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const flagCandidate = useMutation(api.ingestion.flagCandidate);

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

	const hasChanges = !formStatesMatch(form, baselineForm);

	const resetMessages = () => {
		setError(null);
		setSaveMessage(null);
	};

	const updateField = <K extends keyof MobilePlanningFormState>(
		key: K,
		value: MobilePlanningFormState[K],
	) => {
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

	const handleSave = async () => {
		if (request.mode === "create" && !household) return;

		try {
			const payload = buildEditablePlanningPayload(form);
			setIsSaving(true);
			resetMessages();
			if (request.mode === "draftEdit") {
				// Hand the edited draft back to the Ask proposal card; it confirms the
				// proposal with this as editedPayload (no direct Convex write here).
				request.onResolve(buildEditedQuickCreateDraft(payload, request.draft));
				hapticSuccess();
				sheetRef.current?.dismiss();
			} else if (request.mode === "item") {
				await updateItem({
					itemId: request.itemId,
					type: payload.type,
					title: payload.title,
					actionability: payload.actionability,
					summary: payload.summary,
					location: payload.location,
					ownerUserId: payload.ownerUserId,
					allDay: payload.allDay,
					startAt: payload.startAt,
					endAt: payload.endAt,
					dueAt: payload.dueAt,
				});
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
				await createItem({
					householdId: household._id,
					type: payload.type,
					title: payload.title,
					actionability: payload.actionability,
					summary: payload.summary,
					location: payload.location,
					ownerUserId: payload.ownerUserId,
					allDay: payload.allDay,
					startAt: payload.startAt,
					endAt: payload.endAt,
					dueAt: payload.dueAt,
				});
				trackEvent("item_created", { source: request.source });
				hapticSuccess();
				sheetRef.current?.dismiss();
			}
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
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
			await updateCandidate({
				candidateId: request.candidate._id,
				itemType: payload.type,
				title: payload.title,
				actionability: payload.actionability,
				summary: payload.summary,
				location: payload.location,
				allDay: payload.allDay,
				startAt: payload.startAt,
				endAt: payload.endAt,
				dueAt: payload.dueAt,
			});
			await approveCandidate({ candidateId: request.candidate._id });
			trackEvent("inbox_candidate_approved", {
				itemType: payload.type,
			});
			hapticSuccess();
			sheetRef.current?.dismiss();
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
		} finally {
			setIsSaving(false);
		}
	};

	const handleDismissCandidate = async () => {
		if (request.mode !== "candidate") return;

		try {
			setIsSaving(true);
			resetMessages();
			await dismissCandidate({ candidateId: request.candidate._id });
			trackEvent("inbox_candidate_dismissed", {
				itemType: request.candidate.itemType,
			});
			hapticWarning();
			sheetRef.current?.dismiss();
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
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
			sheetRef.current?.dismiss();
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
		} finally {
			setIsSaving(false);
		}
	};

	const handleDismissItem = async () => {
		if (request.mode !== "item") return;

		try {
			setIsSaving(true);
			resetMessages();
			await dismissItem({ itemId: request.itemId });
			trackEvent("item_dismissed", { source: "drawer" });
			hapticWarning();
			sheetRef.current?.dismiss();
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
		} finally {
			setIsSaving(false);
		}
	};

	const handleStatusChange = async (status: ItemStatusChange) => {
		if (request.mode !== "item") return;

		try {
			setIsSaving(true);
			resetMessages();
			await setItemStatus({ itemId: request.itemId, status });
			trackEvent("inbox_item_status_changed", {
				source: "drawer",
				status,
			});
			hapticSuccess();
			if (status === "active") {
				setSaveMessage("Item reopened.");
			} else {
				sheetRef.current?.dismiss();
			}
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
		} finally {
			setIsSaving(false);
		}
	};

	const getMessageContext = (): {
		message: CreateTaskSheetMessageContext;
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
		sheetRef.current?.dismiss();
		const params: { messageId: string; from: "inbox"; highlight?: string } = {
			messageId: message._id,
			from: "inbox",
		};
		if (evidenceText) params.highlight = evidenceText;
		router.push({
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
