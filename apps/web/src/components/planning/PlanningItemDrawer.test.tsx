import type { Id } from "@convex/_generated/dataModel";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentPropsWithoutRef } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { PlanningItemDrawer } from "./PlanningItemDrawer";

vi.mock("@/components/billing/usePlanningWriteGate", () => ({
	usePlanningWriteGate: () => ({
		prompt: null,
		ensureCanWrite: () => true,
		handleWriteError: () => false,
		showPrompt: vi.fn(),
		closePrompt: vi.fn(),
		openBilling: vi.fn(),
	}),
}));

type MockLinkProps = ComponentPropsWithoutRef<"a"> & {
	to?: string;
	params?: unknown;
	search?: unknown;
	preload?: unknown;
};

const mockedApi = vi.hoisted(() => ({
	ingestion: {
		updateCandidate: { name: "updateCandidate" },
		approveCandidate: { name: "approveCandidate" },
		dismissCandidate: { name: "dismissCandidate" },
		restoreCandidate: { name: "restoreCandidate" },
		flagCandidate: { name: "flagCandidate" },
	},
	items: {
		getById: { name: "getById" },
		create: { name: "createItem" },
		createFromAssistant: { name: "createFromAssistant" },
		update: { name: "updateItem" },
		dismiss: { name: "dismissItem" },
		restore: { name: "restoreItem" },
		setStatus: { name: "setItemStatus" },
	},
	household_members: {
		getMembersWithUsers: { name: "getMembersWithUsers" },
	},
	item_series: {
		getForItem: { name: "seriesGetForItem" },
		updateThisAndFuture: { name: "updateThisAndFuture" },
		deleteThisAndFuture: { name: "deleteThisAndFuture" },
	},
	quickcreate: {
		parse: { name: "quickcreateParse" },
	},
}));

let selectedItem:
	| {
			_id: Id<"items">;
			householdId: Id<"households">;
			updatedAt: number;
			actionability: "action" | "fyi";
			status?: "new" | "active" | "done" | "dismissed";
			type:
				| "task"
				| "event"
				| "deadline"
				| "payment"
				| "form"
				| "pickup"
				| "bring"
				| "other";
			title: string;
			summary?: string;
			location?: string;
			ownerUserId?: Id<"users">;
			dueAt?: number;
			startAt?: number;
			endAt?: number;
			allDay?: boolean;
			evidenceText?: string;
			message: {
				_id: Id<"messages">;
				subject?: string;
				fromName?: string;
				fromAddress?: string;
				receivedAt: number;
				snippet?: string;
			} | null;
	  }
	| null
	| undefined;

let selectedSeriesInfo: {
	seriesId: string;
	status: "active" | "ended" | "deleted";
	frequency: "daily" | "weekly" | "monthly" | "yearly";
	interval: number;
	byWeekdays: number[] | null;
	anchorDate: string;
	untilDate: string | null;
	count: number | null;
	timezone: string;
	occurrenceDate: string | null;
	label: string;
} | null = null;

const mutationSpies = vi.hoisted(() => ({
	updateCandidate: vi.fn(async () => undefined),
	approveCandidate: vi.fn(async () => undefined),
	dismissCandidate: vi.fn(async () => undefined),
	flagCandidate: vi.fn(async () => undefined),
	createItem: vi.fn(async () => ({ itemId: "item-created" })),
	createFromAssistant: vi.fn(async () => ({ itemId: "item-created" })),
	updateItem: vi.fn(async () => undefined),
	dismissItem: vi.fn(async () => undefined),
	restoreItem: vi.fn(async () => undefined),
	restoreCandidate: vi.fn(async () => undefined),
	setItemStatus: vi.fn(async () => undefined),
	updateThisAndFuture: vi.fn(async () => undefined),
	deleteThisAndFuture: vi.fn(async () => undefined),
}));

const actionSpies = vi.hoisted(() => ({
	quickcreateParse: vi.fn(async () => ({
		status: "ok",
		drafts: [],
		needsClarification: null,
	})),
}));

vi.mock("@convex/_generated/api", () => ({
	api: mockedApi,
}));

vi.mock("@tanstack/react-router", () => ({
	Link: ({
		children,
		onClick,
		to,
		params,
		search,
		preload,
		...props
	}: MockLinkProps) => {
		void to;
		void params;
		void search;
		void preload;

		return (
			<a
				href="#"
				data-search={search ? JSON.stringify(search) : undefined}
				onClick={(event) => {
					event.preventDefault();
					onClick?.(event);
				}}
				{...props}
			>
				{children}
			</a>
		);
	},
}));

vi.mock("convex/react", () => ({
	useMutation: (fn: { name: string }) => {
		switch (fn.name) {
			case "updateCandidate":
				return mutationSpies.updateCandidate;
			case "approveCandidate":
				return mutationSpies.approveCandidate;
			case "dismissCandidate":
				return mutationSpies.dismissCandidate;
			case "flagCandidate":
				return mutationSpies.flagCandidate;
			case "updateItem":
				return mutationSpies.updateItem;
			case "createItem":
				return mutationSpies.createItem;
			case "createFromAssistant":
				return mutationSpies.createFromAssistant;
			case "dismissItem":
				return mutationSpies.dismissItem;
			case "restoreItem":
				return mutationSpies.restoreItem;
			case "restoreCandidate":
				return mutationSpies.restoreCandidate;
			case "setItemStatus":
				return mutationSpies.setItemStatus;
			case "updateThisAndFuture":
				return mutationSpies.updateThisAndFuture;
			case "deleteThisAndFuture":
				return mutationSpies.deleteThisAndFuture;
			default:
				return async () => undefined;
		}
	},
	useAction: (fn: { name: string }) => {
		if (fn.name === "quickcreateParse") return actionSpies.quickcreateParse;
		return async () => undefined;
	},
}));

vi.mock("@/lib/convexQuery", () => ({
	useConvexQuery: (fn: { name: string }, args: unknown) => {
		if (
			fn.name === "getById" &&
			args &&
			typeof args === "object" &&
			"itemId" in args
		) {
			return selectedItem;
		}
		if (fn.name === "getMembersWithUsers") {
			return [];
		}
		if (fn.name === "seriesGetForItem") {
			return selectedSeriesInfo;
		}
		return null;
	},
}));

describe("PlanningItemDrawer", () => {
	beforeEach(() => {
		selectedItem = undefined;
		selectedSeriesInfo = null;
		for (const spy of Object.values(mutationSpies)) {
			spy.mockClear();
		}
	});

	test("saves candidate edits before approving", async () => {
		const candidate = {
			_id: "candidate1" as Id<"extractionCandidates">,
			updatedAt: 1,
			actionability: "action" as const,
			itemType: "event",
			title: "School concert",
			summary: "Original summary",
			requiresReview: true,
			message: {
				_id: "message1" as Id<"messages">,
				receivedAt: 1,
			},
		};

		render(
			<PlanningItemDrawer
				mode="candidate"
				candidate={candidate}
				open
				onOpenChange={() => undefined}
			/>,
		);

		fireEvent.change(screen.getByLabelText("Title"), {
			target: { value: "Updated concert title" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Approve" }));

		await waitFor(() => {
			expect(mutationSpies.updateCandidate).toHaveBeenCalledWith({
				candidateId: "candidate1",
				title: "Updated concert title",
				summary: "Original summary",
				location: null,
				itemType: "event",
				actionability: "action",
				kidId: null,
				allDay: null,
				startAt: null,
				endAt: null,
				dueAt: null,
			});
			expect(mutationSpies.approveCandidate).toHaveBeenCalledWith({
				candidateId: "candidate1",
			});
		});
		expect(
			mutationSpies.updateCandidate.mock.invocationCallOrder[0],
		).toBeLessThan(mutationSpies.approveCandidate.mock.invocationCallOrder[0]);
	});

	test("runs the full email callback from candidate details", () => {
		const onViewFullEmail = vi.fn();
		const candidate = {
			_id: "candidate1" as Id<"extractionCandidates">,
			updatedAt: 1,
			actionability: "action" as const,
			itemType: "event",
			title: "School concert",
			summary: "Original summary",
			evidenceText: "Concert starts at 6pm",
			requiresReview: true,
			message: {
				_id: "message1" as Id<"messages">,
				receivedAt: 1,
			},
		};

		render(
			<PlanningItemDrawer
				mode="candidate"
				candidate={candidate}
				open
				onOpenChange={() => undefined}
				onViewFullEmail={onViewFullEmail}
			/>,
		);

		fireEvent.click(screen.getByRole("link", { name: /View full email/ }));

		expect(onViewFullEmail).toHaveBeenCalledTimes(1);
	});

	test("dismisses approved items and closes the drawer", async () => {
		const onOpenChange = vi.fn();
		selectedItem = {
			_id: "item1" as Id<"items">,
			householdId: "household1" as Id<"households">,
			updatedAt: 1,
			actionability: "action",
			type: "event",
			title: "School concert",
			startAt: 1,
			message: null,
		};

		render(
			<PlanningItemDrawer
				mode="item"
				itemId={"item1" as Id<"items">}
				open
				onOpenChange={onOpenChange}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Dismiss item" }));

		await waitFor(() => {
			expect(mutationSpies.dismissItem).toHaveBeenCalledWith({
				itemId: "item1",
			});
		});
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	test("does not offer move-to-waiting for approved items", () => {
		selectedItem = {
			_id: "item1" as Id<"items">,
			householdId: "household1" as Id<"households">,
			updatedAt: 1,
			actionability: "action",
			status: "active",
			type: "task",
			title: "Pack snacks",
			message: null,
		};

		render(
			<PlanningItemDrawer
				mode="item"
				itemId={"item1" as Id<"items">}
				open
				onOpenChange={() => undefined}
			/>,
		);

		expect(screen.getByRole("button", { name: "Mark done" })).toBeVisible();
		expect(
			screen.queryByRole("button", { name: "Move to waiting" }),
		).not.toBeInTheDocument();
	});

	test("shows approved item evidence and keeps full email highlighting", () => {
		selectedItem = {
			_id: "item1" as Id<"items">,
			householdId: "household1" as Id<"households">,
			updatedAt: 1,
			actionability: "action",
			type: "event",
			title: "School concert",
			startAt: 1,
			evidenceText: "Concert starts at 6pm",
			message: {
				_id: "message1" as Id<"messages">,
				subject: "Weekly school newsletter",
				fromAddress: "school@example.com",
				receivedAt: 1,
			},
		};

		render(
			<PlanningItemDrawer
				mode="item"
				itemId={"item1" as Id<"items">}
				open
				onOpenChange={() => undefined}
			/>,
		);

		expect(screen.getByText("Extracted from")).toBeInTheDocument();
		expect(screen.getByText("Extracted text")).toBeInTheDocument();
		expect(screen.getByText(/Concert starts at 6pm/)).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: /View full email/ }),
		).toHaveAttribute(
			"data-search",
			JSON.stringify({
				highlight: "Concert starts at 6pm",
				from: "inbox",
			}),
		);
	});

	test("creates a manual item and closes the drawer", async () => {
		const onOpenChange = vi.fn();

		render(
			<PlanningItemDrawer
				mode="create"
				householdId={"household1" as Id<"households">}
				open
				onOpenChange={onOpenChange}
			/>,
		);

		fireEvent.change(screen.getByLabelText("Title"), {
			target: { value: "Pack snacks" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Create item" }));

		await waitFor(() => {
			expect(mutationSpies.createItem).toHaveBeenCalledWith({
				householdId: "household1",
				title: "Pack snacks",
				summary: null,
				location: null,
				type: "task",
				actionability: "action",
				ownerUserId: null,
				kidId: null,
				allowUnassigned: false,
				allDay: null,
				startAt: null,
				endAt: null,
				dueAt: null,
			});
		});
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	test("prefills the selected day for calendar creation", () => {
		const selectedDay = new Date(2026, 3, 8).getTime();

		render(
			<PlanningItemDrawer
				mode="create"
				householdId={"household1" as Id<"households">}
				initialValues={{ allDay: true, startAt: selectedDay }}
				open
				onOpenChange={() => undefined}
			/>,
		);

		expect(screen.getByText("New item")).toBeInTheDocument();
		expect(screen.getByRole("checkbox")).toBeChecked();
		expect(screen.getByLabelText("Start")).toHaveTextContent(
			/8 Apr 2026|Apr 8, 2026/,
		);
	});

	test("shows and saves location when editing an item", async () => {
		const startAt = new Date(2026, 3, 23, 9, 0, 0).getTime();
		selectedItem = {
			_id: "item1" as Id<"items">,
			householdId: "household1" as Id<"households">,
			updatedAt: 1,
			actionability: "action",
			type: "event",
			title: "School concert",
			location: "Auditorium",
			startAt,
			message: null,
		};

		render(
			<PlanningItemDrawer
				mode="item"
				itemId={"item1" as Id<"items">}
				open
				onOpenChange={() => undefined}
			/>,
		);

		expect(screen.getByLabelText("Location")).toHaveValue("Auditorium");
		fireEvent.change(screen.getByLabelText("Location"), {
			target: { value: "Main hall" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

		await waitFor(() => {
			expect(mutationSpies.updateItem).toHaveBeenCalledWith({
				itemId: "item1",
				title: "School concert",
				summary: null,
				location: "Main hall",
				type: "event",
				actionability: "action",
				ownerUserId: null,
				kidId: null,
				allDay: null,
				startAt,
				endAt: null,
				dueAt: null,
			});
		});
	});

	test("preserves in-progress edits across reactive updates for the same record", () => {
		const candidate = {
			_id: "candidate1" as Id<"extractionCandidates">,
			updatedAt: 1,
			actionability: "action" as const,
			itemType: "event",
			title: "School concert",
			summary: "Original summary",
			requiresReview: true,
			message: {
				_id: "message1" as Id<"messages">,
				receivedAt: 1,
			},
		};
		const onOpenChange = vi.fn();

		const { rerender } = render(
			<PlanningItemDrawer
				mode="candidate"
				candidate={candidate}
				open
				onOpenChange={onOpenChange}
			/>,
		);

		fireEvent.change(screen.getByLabelText("Title"), {
			target: { value: "Draft title" },
		});

		rerender(
			<PlanningItemDrawer
				mode="candidate"
				candidate={{ ...candidate, title: "Server title", updatedAt: 2 }}
				open
				onOpenChange={onOpenChange}
			/>,
		);

		expect(screen.getByLabelText("Title")).toHaveValue("Draft title");
	});

	test("resets candidate detail edits when reopening the same record", () => {
		const candidate = {
			_id: "candidate1" as Id<"extractionCandidates">,
			updatedAt: 1,
			actionability: "action" as const,
			itemType: "event",
			title: "School concert",
			summary: "Original summary",
			requiresReview: true,
			message: {
				_id: "message1" as Id<"messages">,
				receivedAt: 1,
			},
		};

		const { rerender } = render(
			<PlanningItemDrawer
				mode="candidate"
				candidate={candidate}
				open
				onOpenChange={() => undefined}
			/>,
		);

		fireEvent.change(screen.getByLabelText("Title"), {
			target: { value: "Draft title" },
		});

		rerender(
			<PlanningItemDrawer
				mode="candidate"
				candidate={candidate}
				open={false}
				onOpenChange={() => undefined}
			/>,
		);

		rerender(
			<PlanningItemDrawer
				mode="candidate"
				candidate={candidate}
				open
				onOpenChange={() => undefined}
			/>,
		);

		expect(screen.getByLabelText("Title")).toHaveValue("School concert");
	});

	test("resets transient flag state when reopening the same candidate", () => {
		const candidate = {
			_id: "candidate1" as Id<"extractionCandidates">,
			updatedAt: 1,
			actionability: "action" as const,
			itemType: "event",
			title: "School concert",
			summary: "Original summary",
			requiresReview: true,
			message: {
				_id: "message1" as Id<"messages">,
				receivedAt: 1,
			},
		};

		const { rerender } = render(
			<PlanningItemDrawer
				mode="candidate"
				candidate={candidate}
				open
				onOpenChange={() => undefined}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Flag as incorrect" }));
		fireEvent.click(screen.getByRole("button", { name: "Wrong date/time" }));
		fireEvent.change(screen.getByPlaceholderText("Add context for the team"), {
			target: { value: "Parsed the wrong date" },
		});

		rerender(
			<PlanningItemDrawer
				mode="candidate"
				candidate={candidate}
				open={false}
				onOpenChange={() => undefined}
			/>,
		);

		rerender(
			<PlanningItemDrawer
				mode="candidate"
				candidate={candidate}
				open
				onOpenChange={() => undefined}
			/>,
		);

		expect(
			screen.queryByPlaceholderText("Add context for the team"),
		).not.toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Flag as incorrect" }));
		expect(screen.getByPlaceholderText("Add context for the team")).toHaveValue(
			"",
		);
	});

	describe("recurring series scope routing", () => {
		const seriesItem = () => {
			selectedItem = {
				_id: "item1" as Id<"items">,
				householdId: "household1" as Id<"households">,
				updatedAt: 1,
				actionability: "action",
				status: "active",
				type: "event",
				title: "Soccer practice",
				startAt: Date.parse("2026-07-07T16:00:00+08:00"),
				message: null,
			};
			selectedSeriesInfo = {
				seriesId: "series1",
				status: "active",
				frequency: "weekly",
				interval: 1,
				byWeekdays: [2],
				anchorDate: "2026-07-07",
				untilDate: null,
				count: null,
				timezone: "Asia/Singapore",
				occurrenceDate: "2026-07-14",
				label: "Weekly on Tue",
			};
		};

		test("dismissing a series occurrence asks for a scope", async () => {
			seriesItem();
			render(
				<PlanningItemDrawer
					mode="item"
					itemId={"item1" as Id<"items">}
					open
					onOpenChange={() => undefined}
				/>,
			);

			fireEvent.click(screen.getByRole("button", { name: "Dismiss item" }));
			// No mutation yet — the scope dialog intercepts.
			expect(mutationSpies.dismissItem).not.toHaveBeenCalled();
			expect(screen.getByText(/This item repeats/)).toBeVisible();

			fireEvent.click(
				screen.getByRole("button", { name: "This and future occurrences" }),
			);
			await waitFor(() => {
				expect(mutationSpies.deleteThisAndFuture).toHaveBeenCalledWith({
					itemId: "item1",
				});
			});
			expect(mutationSpies.dismissItem).not.toHaveBeenCalled();
		});

		test("choosing just this occurrence uses the plain dismiss", async () => {
			seriesItem();
			render(
				<PlanningItemDrawer
					mode="item"
					itemId={"item1" as Id<"items">}
					open
					onOpenChange={() => undefined}
				/>,
			);

			fireEvent.click(screen.getByRole("button", { name: "Dismiss item" }));
			fireEvent.click(
				screen.getByRole("button", { name: "Just this occurrence" }),
			);
			await waitFor(() => {
				expect(mutationSpies.dismissItem).toHaveBeenCalledWith({
					itemId: "item1",
				});
			});
			expect(mutationSpies.deleteThisAndFuture).not.toHaveBeenCalled();
		});

		test("saving a series occurrence routes this-and-future edits", async () => {
			seriesItem();
			render(
				<PlanningItemDrawer
					mode="item"
					itemId={"item1" as Id<"items">}
					open
					onOpenChange={() => undefined}
				/>,
			);

			fireEvent.change(screen.getByLabelText("Title"), {
				target: { value: "Swim practice" },
			});
			fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
			expect(mutationSpies.updateItem).not.toHaveBeenCalled();

			fireEvent.click(
				screen.getByRole("button", { name: "This and future occurrences" }),
			);
			await waitFor(() => {
				expect(mutationSpies.updateThisAndFuture).toHaveBeenCalledWith(
					expect.objectContaining({
						itemId: "item1",
						title: "Swim practice",
						recurrence: { frequency: "weekly", interval: 1, byWeekdays: [2] },
					}),
				);
			});
			expect(mutationSpies.updateItem).not.toHaveBeenCalled();
		});

		test("non-series items keep the direct save path", async () => {
			selectedItem = {
				_id: "item1" as Id<"items">,
				householdId: "household1" as Id<"households">,
				updatedAt: 1,
				actionability: "action",
				status: "active",
				type: "task",
				title: "Pack snacks",
				message: null,
			};

			render(
				<PlanningItemDrawer
					mode="item"
					itemId={"item1" as Id<"items">}
					open
					onOpenChange={() => undefined}
				/>,
			);

			fireEvent.change(screen.getByLabelText("Title"), {
				target: { value: "Pack more snacks" },
			});
			fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
			await waitFor(() => {
				expect(mutationSpies.updateItem).toHaveBeenCalled();
			});
			expect(mutationSpies.updateThisAndFuture).not.toHaveBeenCalled();
		});
	});
});
