import { useEffect, useMemo, useRef, useState } from "react";
import {
	createFormState,
	type DrawerRecord,
	EMPTY_FORM,
	formatInputValue,
	formStatesMatch,
	type PlanningFormState,
	type PlanningTimingMode,
	parseInputValue,
	setPlanningTimingMode,
} from "./planningItemDrawerShared";

interface UsePlanningItemDrawerDraftOptions {
	record: DrawerRecord | null;
	recordIdentity: string | null;
	open: boolean;
}

export const usePlanningItemDrawerDraft = ({
	record,
	recordIdentity,
	open,
}: UsePlanningItemDrawerDraftOptions) => {
	const [form, setForm] = useState<PlanningFormState>(() =>
		record ? createFormState(record) : EMPTY_FORM,
	);
	const [baselineForm, setBaselineForm] = useState<PlanningFormState>(() =>
		record ? createFormState(record) : EMPTY_FORM,
	);
	const [initializedRecordIdentity, setInitializedRecordIdentity] = useState<
		string | null
	>(() => (record && recordIdentity ? recordIdentity : null));
	const previousOpenRef = useRef(open);

	useEffect(() => {
		const previousOpen = previousOpenRef.current;
		previousOpenRef.current = open;

		if (!record || !recordIdentity) {
			setForm(EMPTY_FORM);
			setBaselineForm(EMPTY_FORM);
			setInitializedRecordIdentity(null);
			return;
		}

		const identityChanged = initializedRecordIdentity !== recordIdentity;
		const reopened = open && !previousOpen;
		if (!identityChanged && !reopened) return;

		const nextForm = createFormState(record);
		setForm(nextForm);
		setBaselineForm(nextForm);
		setInitializedRecordIdentity(recordIdentity);
	}, [initializedRecordIdentity, open, record, recordIdentity]);

	const isDirty = useMemo(
		() => !formStatesMatch(form, baselineForm),
		[baselineForm, form],
	);

	const updateField = <K extends keyof PlanningFormState>(
		key: K,
		value: PlanningFormState[K],
	) => {
		setForm((current) => ({ ...current, [key]: value }));
	};

	const updateTimingMode = (timingMode: PlanningTimingMode) => {
		setForm((current) => setPlanningTimingMode(current, timingMode));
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

	const markSaved = () => {
		setBaselineForm(form);
	};

	return {
		form,
		isDirty,
		updateField,
		updateTimingMode,
		handleAllDayChange,
		markSaved,
	};
};
