import { buildEditablePlanningPayload } from "@solenne/planning";
import {
	createEmptyForm,
	ensurePickerDefaultValues,
} from "./CreateTaskSheetSession";

describe("CreateTaskSheetSession", () => {
	test("commits the visible default due date when a due picker is shown", () => {
		const form = ensurePickerDefaultValues(
			{
				...createEmptyForm(),
				title: "Return permission slip",
				timingMode: "due",
			},
			new Date(2026, 4, 24, 13, 45),
		);

		expect(form.dueAt).toBe("2026-05-24T13:45");
		expect(() => buildEditablePlanningPayload(form)).not.toThrow();
	});

	test("fills start and end picker defaults without replacing existing dates", () => {
		const form = ensurePickerDefaultValues(
			{
				...createEmptyForm(),
				timingMode: "range",
				startAt: "2026-05-25T08:30",
			},
			new Date(2026, 4, 24, 9, 0),
		);

		expect(form.startAt).toBe("2026-05-25T08:30");
		expect(form.endAt).toBe("2026-05-25T09:30");
	});
});
