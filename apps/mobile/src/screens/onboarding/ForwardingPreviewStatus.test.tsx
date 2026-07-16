import { act, fireEvent, render, screen } from "@testing-library/react-native";

jest.mock("@/lib/analytics", () => ({ trackEvent: jest.fn() }));

import { trackEvent } from "@/lib/analytics";
import {
	type ForwardingPreview,
	ForwardingPreviewStatus,
} from "./ForwardingPreviewStatus";

jest.mock("@/design/primitives", () => ({
	Button: ({
		children,
		disabled,
		isLoading,
		onPress,
	}: {
		children: string;
		disabled?: boolean;
		isLoading?: boolean;
		onPress?: () => void;
	}) => {
		const { Pressable, Text } = require("react-native");
		return (
			<Pressable
				accessibilityRole="button"
				disabled={disabled || isLoading}
				onPress={onPress}
			>
				<Text>{children}</Text>
			</Pressable>
		);
	},
}));

jest.mock("@/design/tokens", () => ({
	solenneColors: { sageDark: "#000" },
}));

const TIMEOUT_LINE =
	"Taking longer than usual? We'll email you the moment it's ready.";

const renderStatus = (
	preview: ForwardingPreview,
	overrides?: { onConfirm?: () => void; onSkip?: () => void },
) =>
	render(
		<ForwardingPreviewStatus
			preview={preview}
			isCompleting={false}
			onConfirm={overrides?.onConfirm ?? jest.fn()}
			onSkip={overrides?.onSkip ?? jest.fn()}
		/>,
	);

describe("ForwardingPreviewStatus", () => {
	beforeEach(() => {
		jest.mocked(trackEvent).mockClear();
	});

	test("waiting shows the watching line and the skip link", () => {
		const onSkip = jest.fn();
		renderStatus({ state: "waiting" }, { onSkip });

		expect(screen.getByText("Watching for your first email…")).toBeTruthy();
		fireEvent.press(screen.getByText("I'll do this later"));
		expect(onSkip).toHaveBeenCalledTimes(1);
	});

	test("processing shows the reading line with the truncated subject", () => {
		renderStatus({ state: "processing", subject: "Field trip Friday" });

		expect(
			screen.getByText("Your email arrived — Solenne is reading it…"),
		).toBeTruthy();
		expect(screen.getByText("“Field trip Friday”")).toBeTruthy();
		expect(screen.getByText("I'll do this later")).toBeTruthy();
	});

	test("ready celebrates the count and confirms via the review button", () => {
		const onConfirm = jest.fn();
		renderStatus(
			{ state: "ready", candidateCount: 3, messageId: "m1" },
			{ onConfirm },
		);

		expect(
			screen.getByText("Solenne found 3 things in your email."),
		).toBeTruthy();
		expect(screen.queryByText("I'll do this later")).toBeNull();
		fireEvent.press(screen.getByText("Review what we found"));
		expect(onConfirm).toHaveBeenCalledTimes(1);
	});

	test("ready singular uses 'thing'", () => {
		renderStatus({ state: "ready", candidateCount: 1, messageId: "m1" });

		expect(
			screen.getByText("Solenne found 1 thing in your email."),
		).toBeTruthy();
	});

	test("noResult keeps listening copy and the skip link", () => {
		renderStatus({ state: "noResult" });

		expect(
			screen.getByText(
				"We read it but didn't find dates, deadlines, or to-dos — try a permission slip, fee notice, or event invite.",
			),
		).toBeTruthy();
		expect(screen.getByText("I'll do this later")).toBeTruthy();
	});

	test("failed asks the user to forward again and keeps the skip link", () => {
		renderStatus({ state: "failed" });

		expect(
			screen.getByText(
				"Something went wrong reading that email — please forward it again.",
			),
		).toBeTruthy();
		expect(screen.getByText("I'll do this later")).toBeTruthy();
	});

	test("tracks each distinct preview state once, deduping same-state re-renders", () => {
		const view = renderStatus({ state: "waiting" });
		expect(trackEvent).toHaveBeenCalledTimes(1);
		expect(trackEvent).toHaveBeenCalledWith(
			"forwarding_preview_state_reached",
			{
				state: "waiting",
			},
		);

		// Same state again (reactive re-render): no duplicate event.
		view.rerender(
			<ForwardingPreviewStatus
				preview={{ state: "waiting" }}
				isCompleting={false}
				onConfirm={jest.fn()}
				onSkip={jest.fn()}
			/>,
		);
		expect(trackEvent).toHaveBeenCalledTimes(1);

		view.rerender(
			<ForwardingPreviewStatus
				preview={{ state: "processing", subject: "Field trip" }}
				isCompleting={false}
				onConfirm={jest.fn()}
				onSkip={jest.fn()}
			/>,
		);
		expect(trackEvent).toHaveBeenLastCalledWith(
			"forwarding_preview_state_reached",
			{ state: "processing" },
		);

		view.rerender(
			<ForwardingPreviewStatus
				preview={{ state: "ready", candidateCount: 3, messageId: "m1" }}
				isCompleting={false}
				onConfirm={jest.fn()}
				onSkip={jest.fn()}
			/>,
		);
		expect(trackEvent).toHaveBeenLastCalledWith(
			"forwarding_preview_state_reached",
			{ state: "ready", candidateCount: 3 },
		);
		expect(trackEvent).toHaveBeenCalledTimes(3);
	});

	test("tracks a state again when it recurs after leaving", () => {
		const view = renderStatus({ state: "noResult" });
		view.rerender(
			<ForwardingPreviewStatus
				preview={{ state: "processing" }}
				isCompleting={false}
				onConfirm={jest.fn()}
				onSkip={jest.fn()}
			/>,
		);
		view.rerender(
			<ForwardingPreviewStatus
				preview={{ state: "noResult" }}
				isCompleting={false}
				onConfirm={jest.fn()}
				onSkip={jest.fn()}
			/>,
		);

		const noResultCalls = jest
			.mocked(trackEvent)
			.mock.calls.filter(
				([, props]) =>
					(props as { state?: string } | undefined)?.state === "noResult",
			);
		expect(noResultCalls).toHaveLength(2);
	});

	test("shows the soft-timeout line after 10 minutes of waiting/processing", () => {
		jest.useFakeTimers();
		try {
			const view = renderStatus({ state: "waiting" });
			expect(screen.queryByText(TIMEOUT_LINE)).toBeNull();

			act(() => {
				jest.advanceTimersByTime(9 * 60 * 1000);
			});
			// waiting -> processing must not reset the timer
			view.rerender(
				<ForwardingPreviewStatus
					preview={{ state: "processing" }}
					isCompleting={false}
					onConfirm={jest.fn()}
					onSkip={jest.fn()}
				/>,
			);
			act(() => {
				jest.advanceTimersByTime(60 * 1000);
			});
			expect(screen.getByText(TIMEOUT_LINE)).toBeTruthy();

			// leaving the listening pair clears the line
			view.rerender(
				<ForwardingPreviewStatus
					preview={{ state: "noResult" }}
					isCompleting={false}
					onConfirm={jest.fn()}
					onSkip={jest.fn()}
				/>,
			);
			expect(screen.queryByText(TIMEOUT_LINE)).toBeNull();
		} finally {
			jest.useRealTimers();
		}
	});
});
