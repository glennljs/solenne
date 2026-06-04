import { useMemo, useState } from "react";
import {
	formatInputValue,
	formStatesMatch,
	type PlanningFormState,
	type PlanningTimingMode,
	parseInputValue,
	setPlanningTimingMode,
} from "./planningItemDrawerShared";

interface UsePlanningItemDrawerDraftOptions {
	initialForm: PlanningFormState;
}

export const usePlanningItemDrawerDraft = ({
	initialForm,
}: UsePlanningItemDrawerDraftOptions) => {
	const [form, setForm] = useState<PlanningFormState>(() => initialForm);
	const [baselineForm, setBaselineForm] = useState<PlanningFormState>(
		() => initialForm,
	);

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

	// Replace the entire form (and reset the dirty baseline). Used to seed the
	// create form from a parsed Quick-Create draft so the draft reads as a fresh,
	// non-dirty starting point the user can edit before committing.
	const reset = (nextForm: PlanningFormState) => {
		setForm(nextForm);
		setBaselineForm(nextForm);
	};

	return {
		form,
		isDirty,
		updateField,
		updateTimingMode,
		handleAllDayChange,
		markSaved,
		reset,
	};
};
