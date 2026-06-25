import { api } from "@convex/_generated/api";
import { useMatches } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import {
	ACTIONS,
	EVENTS,
	type EventData,
	Joyride,
	STATUS,
	type Step,
} from "react-joyride";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { useMobileNav } from "./shell/MobileNavContext";

type TourContextValue = {
	start: () => void;
	isDemoPreviewActive: boolean;
};

const TourContext = createContext<TourContextValue | null>(null);

export function useProductTour(): TourContextValue {
	const ctx = useContext(TourContext);
	if (!ctx) {
		throw new Error("useProductTour must be used inside ProductTourProvider");
	}
	return ctx;
}

const STEP_IDS = [
	"welcome",
	"forwarding",
	"candidates",
	"sections",
	"ask",
	"calendar",
	"settings",
] as const;

const TOUR_STYLES = {
	options: {
		primaryColor: "hsl(128 15% 42%)",
		backgroundColor: "hsl(0 0% 100%)",
		textColor: "hsl(40 16% 10%)",
		arrowColor: "hsl(0 0% 100%)",
		overlayColor: "rgba(40, 32, 24, 0.45)",
		zIndex: 60,
		width: "min(360px, calc(100vw - 32px))",
	},
	tooltip: {
		borderRadius: 12,
		fontFamily: "inherit",
		padding: 22,
	},
	tooltipContainer: {
		textAlign: "left" as const,
	},
	tooltipTitle: {
		fontSize: 16,
		fontWeight: 600,
		margin: 0,
	},
	tooltipContent: {
		fontSize: 14,
		lineHeight: 1.55,
		paddingTop: 10,
		paddingBottom: 18,
	},
	tooltipFooter: {
		marginTop: 4,
	},
	buttonNext: {
		borderRadius: 8,
		fontSize: 14,
		fontWeight: 500,
		padding: "8px 14px",
	},
	buttonBack: {
		fontSize: 14,
		color: "hsl(40 12% 45%)",
		marginRight: 8,
	},
	buttonSkip: {
		fontSize: 13,
		color: "hsl(40 12% 45%)",
	},
} as const;

const LG_BREAKPOINT = "(min-width: 1024px)";
const DRAWER_OPEN_DELAY_MS = 350;

function useIsLargeViewport(): boolean {
	const [isLarge, setIsLarge] = useState(() => {
		if (typeof window === "undefined") return false;
		if (typeof window.matchMedia !== "function") return false;
		return window.matchMedia(LG_BREAKPOINT).matches;
	});

	useEffect(() => {
		if (typeof window === "undefined") return;
		if (typeof window.matchMedia !== "function") return;
		const mql = window.matchMedia(LG_BREAKPOINT);
		const onChange = (e: MediaQueryListEvent) => setIsLarge(e.matches);
		mql.addEventListener("change", onChange);
		return () => mql.removeEventListener("change", onChange);
	}, []);

	return isLarge;
}

function findVariantElement(idBase: string): HTMLElement | null {
	return (
		document.querySelector<HTMLElement>(`[data-tour-id="${idBase}-mobile"]`) ??
		document.querySelector<HTMLElement>(`[data-tour-id="${idBase}-desktop"]`)
	);
}

type ProductTourProviderProps = {
	children: ReactNode;
};

export function ProductTourProvider({ children }: ProductTourProviderProps) {
	const user = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const matches = useMatches();
	const currentPath = matches[matches.length - 1]?.pathname ?? "";
	const isLarge = useIsLargeViewport();
	const isMobile = !isLarge;
	const mobileNav = useMobileNav();

	const completeTour = useMutation(api.users.completeProductTour);
	const skipTour = useMutation(api.users.skipProductTour);

	const [run, setRun] = useState(false);
	const [stepIndex, setStepIndex] = useState(0);
	const [hasAutoStarted, setHasAutoStarted] = useState(false);
	const [isDemoPreviewActive, setIsDemoPreviewActive] = useState(false);

	const closeMobileDrawerIfOpen = useCallback(() => {
		if (mobileNav.open) mobileNav.setOpen(false);
	}, [mobileNav]);

	const openMobileDrawerForStep = useCallback(async () => {
		if (!isMobile) return;
		mobileNav.setOpen(true);
		await new Promise((resolve) =>
			window.setTimeout(resolve, DRAWER_OPEN_DELAY_MS),
		);
	}, [isMobile, mobileNav]);

	const steps = useMemo<Step[]>(
		() => [
			{
				id: STEP_IDS[0],
				target: "body",
				title: "Welcome to Solenne!",
				content:
					"Solenne turns school emails into a clear plan for your week — deadlines, events, and to-dos in one place. Here's a quick tour, under a minute.",
				placement: "center",
				disableBeacon: true,
			},
			{
				id: STEP_IDS[1],
				target: '[data-tour-id="tour-forwarding"]',
				title: "Your Solenne address",
				content:
					"Forward any school email here — permission slips, fee notices, event invites — and Solenne reads it for you.",
				placement: "bottom",
			},
			{
				id: STEP_IDS[2],
				target: '[data-tour-id="tour-candidate-queue"]',
				title: "Suggestions to review",
				content:
					"When an email arrives, Solenne extracts deadlines, events, and to-dos as suggestions. You approve, edit, or dismiss — nothing is added without a tap.",
				placement: "bottom",
			},
			{
				id: STEP_IDS[3],
				target: '[data-tour-id="tour-inbox-sections"]',
				title: "Sorted by what's next",
				content:
					"Approved items land here, sorted by what needs attention. Quick-tap ✓ to mark done when something is handled.",
				placement: "top",
			},
			{
				id: STEP_IDS[4],
				target: () => findVariantElement("tour-nav-ask"),
				title: "Meet Sol",
				content:
					"Sol helps you make sense of the week. Ask about deadlines, events, or tasks, and get a quick answer from your household plan.",
				placement: isMobile ? "right-start" : "right",
				before: openMobileDrawerForStep,
			},
			{
				id: STEP_IDS[5],
				target: () => findVariantElement("tour-nav-calendar"),
				title: "Calendar view",
				content:
					"Same items, calendar view. Switch between month, week, and day to plan around school events.",
				placement: isMobile ? "right-start" : "right",
				before: openMobileDrawerForStep,
			},
			{
				id: STEP_IDS[6],
				target: () => findVariantElement("tour-household-settings"),
				title: "Invite your household",
				content:
					"Invite your partner so you both see the same inbox and can split who handles what. Forwarding and notifications live here too.",
				placement: isMobile ? "right-start" : "right",
				before: openMobileDrawerForStep,
			},
		],
		[isMobile, openMobileDrawerForStep],
	);

	const eligibleForAutoStart = useMemo(() => {
		if (!user || !household) return false;
		if (!user.onboardingCompletedAt) return false;
		if (user.productTourCompletedAt || user.productTourSkippedAt) return false;
		if (currentPath !== "/inbox") return false;
		return true;
	}, [user, household, currentPath]);

	useEffect(() => {
		if (run || hasAutoStarted) return;
		if (!eligibleForAutoStart) return;
		const id = window.setTimeout(() => {
			setStepIndex(0);
			setIsDemoPreviewActive(true);
			setRun(true);
			setHasAutoStarted(true);
			trackEvent("product_tour_started", { trigger: "auto" });
			trackEvent("product_tour_step_viewed", {
				stepId: STEP_IDS[0],
				stepIndex: 0,
			});
		}, 600);
		return () => window.clearTimeout(id);
	}, [eligibleForAutoStart, run, hasAutoStarted]);

	const start = useCallback(() => {
		setStepIndex(0);
		setIsDemoPreviewActive(true);
		setRun(true);
		trackEvent("product_tour_started", { trigger: "manual" });
		trackEvent("product_tour_step_viewed", {
			stepId: STEP_IDS[0],
			stepIndex: 0,
		});
	}, []);

	const handleEvent = useCallback(
		(data: EventData) => {
			const { action, index, status, type } = data;

			if (
				status === STATUS.FINISHED ||
				type === EVENTS.TOUR_END ||
				action === ACTIONS.COMPLETE
			) {
				setRun(false);
				setIsDemoPreviewActive(false);
				closeMobileDrawerIfOpen();
				trackEvent("product_tour_completed");
				void completeTour({});
				return;
			}

			if (
				status === STATUS.SKIPPED ||
				action === ACTIONS.SKIP ||
				action === ACTIONS.CLOSE
			) {
				setRun(false);
				setIsDemoPreviewActive(false);
				closeMobileDrawerIfOpen();
				trackEvent("product_tour_skipped", { atStepIndex: index });
				void skipTour({});
				return;
			}

			if (type === EVENTS.STEP_AFTER) {
				if (action === ACTIONS.NEXT && index >= steps.length - 1) {
					setRun(false);
					setIsDemoPreviewActive(false);
					setStepIndex(0);
					closeMobileDrawerIfOpen();
					trackEvent("product_tour_completed");
					void completeTour({});
					return;
				}
				const nextIndex = action === ACTIONS.PREV ? index - 1 : index + 1;
				if (nextIndex < 0 || nextIndex >= steps.length) return;
				setStepIndex(nextIndex);
				const nextStepId = STEP_IDS[nextIndex];
				if (nextStepId) {
					trackEvent("product_tour_step_viewed", {
						stepId: nextStepId,
						stepIndex: nextIndex,
					});
				}
			}

			if (type === EVENTS.TARGET_NOT_FOUND) {
				// A step's anchor isn't on the page (e.g. the forwarding hint hasn't
				// rendered yet, or a nav item is absent on this layout). Skip ahead to
				// the next step instead of killing the whole tour. If nothing is left,
				// record completion so the tour doesn't auto-restart on every refresh.
				const nextIndex = index + 1;
				if (nextIndex >= steps.length) {
					setRun(false);
					setIsDemoPreviewActive(false);
					setStepIndex(0);
					closeMobileDrawerIfOpen();
					trackEvent("product_tour_completed");
					void completeTour({});
					return;
				}
				setStepIndex(nextIndex);
				const nextStepId = STEP_IDS[nextIndex];
				if (nextStepId) {
					trackEvent("product_tour_step_viewed", {
						stepId: nextStepId,
						stepIndex: nextIndex,
					});
				}
			}
		},
		[closeMobileDrawerIfOpen, completeTour, skipTour, steps.length],
	);

	const value = useMemo<TourContextValue>(
		() => ({ start, isDemoPreviewActive }),
		[start, isDemoPreviewActive],
	);

	return (
		<TourContext.Provider value={value}>
			{children}
			{run ? (
				<Joyride
					steps={steps}
					stepIndex={stepIndex}
					run={run}
					continuous
					scrollToFirstStep
					styles={TOUR_STYLES}
					options={{
						buttons: ["back", "skip", "primary"],
						showProgress: true,
						overlayClickAction: false,
						closeButtonAction: "skip",
						skipBeacon: true,
						blockTargetInteraction: true,
						scrollOffset: 88,
					}}
					onEvent={handleEvent}
					locale={{
						back: "Back",
						close: "Close",
						last: "Finish",
						next: "Next",
						skip: "Skip tour",
					}}
				/>
			) : null}
		</TourContext.Provider>
	);
}
