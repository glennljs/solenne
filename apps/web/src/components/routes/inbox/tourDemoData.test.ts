import { describe, expect, test } from "vitest";
import { groupItemsIntoSections } from "./inboxSections";
import {
	buildTourDemoCandidates,
	buildTourDemoItems,
	getTourPreviewRows,
} from "./tourDemoData";

describe("tour demo data", () => {
	test("uses demo rows only when preview is active and real rows are empty", () => {
		const demoCandidates = ["demo-candidate"];
		const demoItems = ["demo-item"];

		expect(
			getTourPreviewRows({
				isDemoPreviewActive: true,
				candidates: [],
				items: [],
				demoCandidates,
				demoItems,
			}),
		).toEqual({
			candidates: demoCandidates,
			items: demoItems,
		});

		expect(
			getTourPreviewRows({
				isDemoPreviewActive: false,
				candidates: [],
				items: [],
				demoCandidates,
				demoItems,
			}),
		).toEqual({
			candidates: [],
			items: [],
		});
	});

	test("keeps real rows ahead of demo rows", () => {
		const realCandidates = ["real-candidate"];
		const realItems = ["real-item"];

		expect(
			getTourPreviewRows({
				isDemoPreviewActive: true,
				candidates: realCandidates,
				items: realItems,
				demoCandidates: ["demo-candidate"],
				demoItems: ["demo-item"],
			}),
		).toEqual({
			candidates: realCandidates,
			items: realItems,
		});
	});

	test("uses demo item rows when real items do not populate the tour sections", () => {
		expect(
			getTourPreviewRows({
				isDemoPreviewActive: true,
				candidates: [],
				items: ["hidden-real-item"],
				demoCandidates: ["demo-candidate"],
				demoItems: ["demo-item"],
				hasVisibleItems: false,
			}),
		).toEqual({
			candidates: ["demo-candidate"],
			items: ["demo-item"],
		});
	});

	test("builds tour rows that exercise the visible inbox sections", () => {
		const now = new Date(2026, 3, 29, 12).getTime();
		const candidates = buildTourDemoCandidates(now);
		const sections = groupItemsIntoSections(
			buildTourDemoItems(undefined, now),
			now,
		);

		expect(candidates).toHaveLength(2);
		expect(sections.overdue).toHaveLength(1);
		expect(sections.needsAction).toHaveLength(1);
		expect(sections.upcomingEvents).toHaveLength(1);
		expect(sections.waitingOn).toHaveLength(1);
	});
});
