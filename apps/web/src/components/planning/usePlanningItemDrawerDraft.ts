import { useEffect, useMemo, useState } from "react";
import {
	EMPTY_FORM,
	createFormState,
	formStatesMatch,
	formatInputValue,
	parseInputValue,
	type DrawerRecord,
	type PlanningFormState,
} from "./planningItemDrawerShared";

interface UsePlanningItemDrawerDraftOptions {
	open: boolean;
	record: DrawerRecord | null;
	recordIdentity: string | null;
}

export const usePlanningItemDrawerDraft = ({
	open,
	record,
	recordIdentity,
}: UsePlanningItemDrawerDraftOptions) => {
	const [form, setForm] = useState<PlanningFormState>(EMPTY_FORM);
	const [baselineForm, setBaselineForm] = useState<PlanningFormState>(EMPTY_FORM);
	const [initializedRecordIdentity, setInitializedRecordIdentity] = useState<
		string | null
	>(null);

	useEffect(() => {
		if (!open) {
			setInitializedRecordIdentity(null);
			return;
		}
		if (!record || !recordIdentity) return;
		if (initializedRecordIdentity === recordIdentity) return;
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
		handleAllDayChange,
		markSaved,
	};
};
