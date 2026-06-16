import { fireEvent, render, screen } from "@testing-library/react";
import { act, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ProductTourProvider, useProductTour } from "./ProductTour";

const tourState = vi.hoisted(() => ({
	currentPath: "/inbox",
	user: {
		_id: "user_1",
		name: "Glenn Lee",
		email: "glenn@example.com",
		onboardingCompletedAt: 1_712_300_000_000,
		productTourCompletedAt: undefined as number | undefined,
		productTourSkippedAt: undefined as number | undefined,
	},
	household: {
		_id: "household_1",
		name: "Oak House",
	},
	mutationMock: vi.fn(),
	trackEvent: vi.fn(),
	mobileNav: {
		open: false,
		setOpen: vi.fn(),
	},
}));

const queryRefs = vi.hoisted(() => ({
	currentUser: { name: "currentUser" },
	currentHousehold: { name: "currentHousehold" },
}));

vi.mock("@convex/_generated/api", () => ({
	api: {
		users: {
			getCurrentUser: queryRefs.currentUser,
			completeProductTour: { name: "completeProductTour" },
			skipProductTour: { name: "skipProductTour" },
		},
		households: {
			getCurrentHousehold: queryRefs.currentHousehold,
		},
	},
}));

vi.mock("convex/react", () => ({
	useMutation: () => tourState.mutationMock,
}));

vi.mock("@/lib/convexQuery", () => ({
	useConvexQuery: (reference: { name: string }) => {
		if (reference === queryRefs.currentUser) return tourState.user;
		if (reference === queryRefs.currentHousehold) return tourState.household;
		return undefined;
	},
}));

vi.mock("@tanstack/react-router", () => ({
	useMatches: () => [{ pathname: tourState.currentPath }],
}));

vi.mock("@/lib/analytics", () => ({
	trackEvent: tourState.trackEvent,
}));

vi.mock("./shell/MobileNavContext", () => ({
	useMobileNav: () => tourState.mobileNav,
}));

vi.mock("react-joyride", () => ({
	ACTIONS: {
		CLOSE: "close",
		COMPLETE: "complete",
		NEXT: "next",
		PREV: "prev",
		SKIP: "skip",
	},
	EVENTS: {
		STEP_AFTER: "step:after",
		TARGET_NOT_FOUND: "error:target_not_found",
		TOUR_END: "tour:end",
	},
	STATUS: {
		FINISHED: "finished",
		SKIPPED: "skipped",
	},
	Joyride: ({
		steps,
		stepIndex,
		run,
	}: {
		steps: Array<{ id?: string; target: string | (() => HTMLElement | null) }>;
		stepIndex: number;
		run: boolean;
	}) => (
		<div data-testid="product-tour" data-run={run} data-step-index={stepIndex}>
			<div data-testid="product-tour-step-ids">
				{steps.map((step) => step.id).join("|")}
			</div>
			<div data-testid="product-tour-targets">
				{steps
					.map((step) =>
						typeof step.target === "string" ? step.target : "variant-target",
					)
					.join("|")}
			</div>
		</div>
	),
}));

const TourHarness = ({ children }: { children?: ReactNode }) => {
	const tour = useProductTour();
	return (
		<>
			<button type="button" onClick={tour.start}>
				Start tour
			</button>
			{children}
		</>
	);
};

describe("ProductTourProvider", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		tourState.currentPath = "/inbox";
		tourState.user = {
			_id: "user_1",
			name: "Glenn Lee",
			email: "glenn@example.com",
			onboardingCompletedAt: 1_712_300_000_000,
			productTourCompletedAt: undefined,
			productTourSkippedAt: undefined,
		};
		tourState.household = {
			_id: "household_1",
			name: "Oak House",
		};
		tourState.mutationMock.mockReset();
		tourState.trackEvent.mockReset();
		tourState.mobileNav.open = false;
		tourState.mobileNav.setOpen.mockReset();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	test("auto-starts the seven-step product tour for eligible users on the inbox", async () => {
		render(
			<ProductTourProvider>
				<div>Inbox</div>
			</ProductTourProvider>,
		);

		expect(screen.queryByTestId("product-tour")).not.toBeInTheDocument();

		await act(async () => {
			vi.advanceTimersByTime(700);
		});

		expect(screen.getByTestId("product-tour")).toHaveAttribute(
			"data-step-index",
			"0",
		);
		expect(screen.getByTestId("product-tour-step-ids")).toHaveTextContent(
			"welcome|forwarding|candidates|sections|ask|calendar|settings",
		);
		expect(screen.getByTestId("product-tour-targets")).toHaveTextContent(
			'body|[data-tour-id="tour-forwarding"]|[data-tour-id="tour-candidate-queue"]|[data-tour-id="tour-inbox-sections"]|variant-target|variant-target|variant-target',
		);
		expect(tourState.trackEvent).toHaveBeenCalledWith("product_tour_started", {
			trigger: "auto",
		});
		expect(tourState.trackEvent).toHaveBeenCalledWith(
			"product_tour_step_viewed",
			{
				stepId: "welcome",
				stepIndex: 0,
			},
		);
	});

	test("does not auto-start when the user has already completed the tour", async () => {
		tourState.user.productTourCompletedAt = 1_712_300_100_000;

		render(
			<ProductTourProvider>
				<div>Inbox</div>
			</ProductTourProvider>,
		);

		await act(async () => {
			vi.advanceTimersByTime(700);
		});

		expect(screen.queryByTestId("product-tour")).not.toBeInTheDocument();
		expect(tourState.trackEvent).not.toHaveBeenCalled();
	});

	test("manual starts use the manual analytics trigger", async () => {
		tourState.currentPath = "/settings";
		tourState.user.productTourCompletedAt = 1_712_300_100_000;

		render(
			<ProductTourProvider>
				<TourHarness />
			</ProductTourProvider>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Start tour" }));

		expect(screen.getByTestId("product-tour-step-ids")).toHaveTextContent(
			"welcome|forwarding|candidates|sections|ask|calendar|settings",
		);
		expect(tourState.trackEvent).toHaveBeenCalledWith("product_tour_started", {
			trigger: "manual",
		});
	});
});
