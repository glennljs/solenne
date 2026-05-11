import {
	buildEditablePlanningPayload,
	formatInputValue,
	type PlanningTimingMode,
	parseInputValue,
	setPlanningTimingMode,
} from "@solenne/planning";
import { useMutation } from "convex/react";
import { type RefObject, useState } from "react";

import { api } from "@/convex/api";
import type { SheetRef } from "@/design/primitives/Sheet";

import {
	type CreateTaskSheetRequest,
	type MobilePlanningFormState,
} from "./CreateTaskSheetSession";
import type { CreateTaskSheetHousehold } from "./CreateTaskSheetEditorTypes";

type UseCreateTaskSheetEditorStateProps = {
	sheetRef: RefObject<SheetRef | null>;
	request: CreateTaskSheetRequest;
	initialForm: MobilePlanningFormState;
	household: CreateTaskSheetHousehold;
};

export const useCreateTaskSheetEditorState = ({
	sheetRef,
	request,
	initialForm,
	household,
}: UseCreateTaskSheetEditorStateProps) => {
	const createItem = useMutation(api.items.create);
	const updateItem = useMutation(api.items.update);
	const updateCandidate = useMutation(api.ingestion.updateCandidate);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);

	const [form, setForm] = useState<MobilePlanningFormState>(() => initialForm);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const updateField = <K extends keyof MobilePlanningFormState>(
		key: K,
		value: MobilePlanningFormState[K],
	) => {
		setForm((current) => ({ ...current, [key]: value }));
	};

	const handleTimingModeChange = (mode: PlanningTimingMode) => {
		setForm((current) => setPlanningTimingMode(current, mode));
	};

	const handleAllDayChange = (checked: boolean) => {
		setForm((current) => {
			const startAt = parseInputValue(current.startAt, current.allDay);
			const endAt = parseInputValue(current.endAt, current.allDay);
			const dueAt = parseInputValue(current.dueAt, current.allDay);
			return {
				...current,
				allDay: checked,
				startAt: formatInputValue(startAt ?? undefined, checked),
				endAt: formatInputValue(endAt ?? undefined, checked),
				dueAt: formatInputValue(dueAt ?? undefined, checked),
			};
		});
	};

	const handleSave = async () => {
		if (request.mode === "create" && !household) return;

		try {
			const payload = buildEditablePlanningPayload(form);
			setIsSaving(true);
			setError(null);
			if (request.mode === "item") {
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
			}
			sheetRef.current?.dismiss();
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
			setError(null);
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
			setError(null);
			await dismissCandidate({ candidateId: request.candidate._id });
			sheetRef.current?.dismiss();
		} catch (e) {
			setError(e instanceof Error ? e.message : "Something went wrong.");
		} finally {
			setIsSaving(false);
		}
	};

	return {
		form,
		isSaving,
		error,
		setError,
		updateField,
		handleTimingModeChange,
		handleAllDayChange,
		handleSave,
		handleApproveCandidate,
		handleDismissCandidate,
	};
};
