import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { AskPage } from "./AskPage";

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

const mockedApi = vi.hoisted(() => ({
	households: { getCurrentHousehold: { name: "household" } },
	users: { getCurrentUser: { name: "getCurrentUser" } },
	kids: { list: { name: "kidsList" } },
	assistant: {
		listThreads: { name: "listThreads" },
		createThread: { name: "createThread" },
		sendMessage: { name: "sendMessage" },
		listMessages: { name: "listMessages" },
		listPendingProposals: { name: "listPendingProposals" },
		suggestChips: { name: "suggestChips" },
		confirmProposal: { name: "confirmProposal" },
		rejectProposal: { name: "rejectProposal" },
		deleteThread: { name: "deleteThread" },
	},
}));

const state = vi.hoisted(() => ({
	messages: [] as Array<{
		_id: string;
		key?: string;
		text?: string;
		streaming?: boolean;
		message?: { role?: string };
	}>,
	paginationStatus: "Exhausted",
	preloadedMessages: null as null | Array<{
		_id: string;
		text?: string;
		message?: { role?: string };
	}>,
	suggestChips: null as null | {
		chips: Array<{
			id: string;
			label: string;
			tone: "read" | "write";
			intent:
				| "overdue"
				| "dueSoon"
				| "unassigned"
				| "assignedToMe"
				| "thisWeek"
				| "addItem"
				| "reschedule"
				| "ask";
		}>;
	},
}));

const spies = vi.hoisted(() => ({
	send: vi.fn(async (_args: Record<string, unknown>) => ({ status: "ok" })),
	createThread: vi.fn(async () => "t1"),
	deleteThread: vi.fn(async (_args: Record<string, unknown>) => null),
}));

vi.mock("@convex/_generated/api", () => ({ api: mockedApi }));

vi.mock("@convex-dev/agent/react", () => ({
	useThreadMessages: () => ({
		results: state.messages,
		status: state.paginationStatus,
		loadMore: vi.fn(),
	}),
}));

vi.mock("convex/react", () => ({
	useMutation: (fn: { name: string }) =>
		fn.name === "createThread"
			? spies.createThread
			: fn.name === "deleteThread"
				? spies.deleteThread
				: async () => undefined,
	useAction: (fn: { name: string }) =>
		fn.name === "sendMessage" ? spies.send : async () => undefined,
}));

vi.mock("@tanstack/react-query", () => ({
	useQueryClient: () => ({
		getQueryData: (queryKey: unknown[]) => {
			if (queryKey[0] === "listMessages" && state.preloadedMessages) {
				return { page: state.preloadedMessages };
			}
			return undefined;
		},
	}),
}));

vi.mock("@/lib/convexQuery", () => ({
	convexQuery: (fn: { name: string }, args?: unknown) => ({
		queryKey: [fn.name, args],
	}),
	useConvexQuery: (fn: { name: string }) => {
		switch (fn.name) {
			case "household":
				return { _id: "h1" };
			case "listThreads":
				return [{ _id: "t1" }];
			case "listPendingProposals":
				return [];
			case "kidsList":
				return [];
			case "suggestChips":
				return state.suggestChips;
			default:
				return null;
		}
	},
}));

vi.mock("@/lib/logger", () => ({ log: { error: vi.fn() } }));

describe("AskPage", () => {
	beforeEach(() => {
		state.messages = [];
		state.paginationStatus = "Exhausted";
		state.preloadedMessages = null;
		state.suggestChips = null;
		for (const spy of Object.values(spies)) spy.mockClear();
	});

	test("shows the teaching empty state on a fresh thread", async () => {
		render(<AskPage />);

		await waitFor(() => {
			expect(
				screen.getByText("I'm Sol — what's on your plate?"),
			).toBeInTheDocument();
		});
		expect(
			screen.getByRole("button", { name: "What's due this week?" }),
		).toBeInTheDocument();
		expect(
			screen.getByText("I'll always show you a change before it's saved."),
		).toBeInTheDocument();
	});

	test("tapping a chip sends its label to the assistant", async () => {
		render(<AskPage />);

		const chip = await screen.findByRole("button", {
			name: "What's due this week?",
		});
		fireEvent.click(chip);

		await waitFor(() => {
			expect(spies.send).toHaveBeenCalledTimes(1);
		});
		expect(spies.send.mock.calls[0][0]).toMatchObject({
			threadId: "t1",
			text: "What's due this week?",
		});
	});

	test("tapping a data-aware chip sends the visible label to the assistant", async () => {
		state.suggestChips = {
			chips: [
				{
					id: "dueSoon",
					label: 'Is "Pay School Fees" coming up?',
					tone: "read",
					intent: "dueSoon",
				},
			],
		};
		render(<AskPage />);

		const chip = await screen.findByRole("button", {
			name: 'Is "Pay School Fees" coming up?',
		});
		fireEvent.click(chip);

		await waitFor(() => {
			expect(spies.send).toHaveBeenCalledTimes(1);
		});
		expect(spies.send.mock.calls[0][0]).toMatchObject({
			threadId: "t1",
			text: 'Is "Pay School Fees" coming up?',
		});
	});

	test("shows an in-transcript working row while a turn is sending", async () => {
		let resolveSend: (value: { status: "ok" }) => void = () => undefined;
		spies.send.mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					resolveSend = resolve;
				}),
		);
		render(<AskPage />);

		const chip = await screen.findByRole("button", {
			name: "What's due this week?",
		});
		fireEvent.click(chip);

		expect(await screen.findByRole("status")).toHaveTextContent("Thinking");

		resolveSend({ status: "ok" });
		await waitFor(() => {
			expect(screen.queryByRole("status")).not.toBeInTheDocument();
		});
	});

	test("renders streamed assistant text while a turn is still sending", async () => {
		state.messages = [
			{ _id: "m1", text: "What is due?", message: { role: "user" } },
			{
				_id: "stream1",
				key: "t1-2-0",
				text: "Checking your tasks...",
				streaming: true,
				message: { role: "assistant" },
			},
		];
		let resolveSend: (value: { status: "ok" }) => void = () => undefined;
		spies.send.mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					resolveSend = resolve;
				}),
		);
		render(<AskPage />);

		expect(
			await screen.findByText("Checking your tasks..."),
		).toBeInTheDocument();

		fireEvent.change(screen.getByLabelText("Message Sol"), {
			target: { value: "What else?" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Send" }));

		await waitFor(() => {
			expect(spies.send).toHaveBeenCalledTimes(1);
		});
		expect(screen.queryByRole("status")).not.toBeInTheDocument();

		resolveSend({ status: "ok" });
	});

	test("does not show the empty state once the thread has messages", async () => {
		state.messages = [
			{ _id: "m1", text: "Hi", message: { role: "assistant" } },
		];
		render(<AskPage />);

		await waitFor(() => {
			expect(screen.getByText("Hi")).toBeInTheDocument();
		});
		expect(
			screen.queryByText("I'm Sol — what's on your plate?"),
		).not.toBeInTheDocument();
	});

	test("uses preloaded messages while the paginated query is loading", async () => {
		state.paginationStatus = "LoadingFirstPage";
		state.preloadedMessages = [
			{ _id: "m1", text: "Welcome back", message: { role: "assistant" } },
		];

		render(<AskPage />);

		await waitFor(() => {
			expect(screen.getByText("Welcome back")).toBeInTheDocument();
		});
		expect(
			screen.queryByText("I'm Sol — what's on your plate?"),
		).not.toBeInTheDocument();
	});

	test("clears the current chat after confirmation", async () => {
		state.messages = [
			{ _id: "m1", text: "Earlier", message: { role: "assistant" } },
		];
		spies.createThread.mockResolvedValueOnce("t2");
		const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

		try {
			render(<AskPage />);

			const clearButton = await screen.findByRole("button", {
				name: "Clear conversation with Sol",
			});
			await waitFor(() => {
				expect(clearButton).not.toBeDisabled();
			});
			fireEvent.click(clearButton);

			await waitFor(() => {
				expect(spies.deleteThread).toHaveBeenCalledWith({ threadId: "t1" });
			});
			expect(spies.createThread).toHaveBeenCalledWith({});
			expect(confirmSpy.mock.calls[0]?.[0]).toContain(
				"won't change saved items",
			);
		} finally {
			confirmSpy.mockRestore();
		}
	});

	test("scrolls the transcript to the newest message on initial load", async () => {
		state.messages = [
			{ _id: "m1", text: "Earlier", message: { role: "user" } },
			{ _id: "m2", text: "Most recent", message: { role: "assistant" } },
		];
		const scrollHeightSpy = vi
			.spyOn(HTMLElement.prototype, "scrollHeight", "get")
			.mockReturnValue(720);
		const clientHeightSpy = vi
			.spyOn(HTMLElement.prototype, "clientHeight", "get")
			.mockReturnValue(360);

		try {
			render(<AskPage />);

			const transcript = await screen.findByRole("log", {
				name: "Conversation with Sol",
			});
			await waitFor(() => {
				expect(transcript.scrollTop).toBe(720);
			});
			const transcriptText = transcript.textContent ?? "";
			expect(transcriptText.indexOf("Earlier")).toBeLessThan(
				transcriptText.indexOf("Most recent"),
			);
			expect(screen.getByText("Most recent")).toBeInTheDocument();
		} finally {
			scrollHeightSpy.mockRestore();
			clientHeightSpy.mockRestore();
		}
	});

	test("renders assistant markdown without raw HTML", async () => {
		state.messages = [
			{
				_id: "m1",
				text: "**Summary**\n\n- Pay fees\n- Book dentist\n\n[Open item](https://example.com)\n\n<script>alert(1)</script>",
				message: { role: "assistant" },
			},
		];

		const { container } = render(<AskPage />);

		await waitFor(() => {
			expect(screen.getByText("Summary").closest("strong")).not.toBeNull();
		});
		expect(screen.getByRole("list")).toBeInTheDocument();
		expect(screen.getByText("Pay fees").closest("li")).not.toBeNull();
		expect(screen.getByRole("link", { name: "Open item" })).toHaveAttribute(
			"href",
			"https://example.com",
		);
		expect(container.querySelector("script")).toBeNull();
	});
});
