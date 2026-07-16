import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { Button } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";

// Mirrors the `preview` payload on getMobileOnboardingState's v2 forwarding
// step. The query is reactive, so this state flips on its own as the user's
// first forwarded email arrives and is processed.
export type ForwardingPreview =
	| { state: "waiting" }
	| { state: "processing"; subject?: string }
	| { state: "ready"; candidateCount: number; messageId: string }
	| { state: "noResult" }
	| { state: "failed" };

type ForwardingPreviewStatusProps = {
	preview: ForwardingPreview;
	/** True while the confirm/skip mutation is in flight. */
	isCompleting: boolean;
	/** Ready state: "Review what we found" — records the step as confirmed. */
	onConfirm: () => void;
	/** Escape hatch: "I'll do this later" — records the step as skipped. */
	onSkip: () => void;
};

// After 10 minutes of continuous waiting/processing, add a quiet reassurance
// line without changing the live state.
const SOFT_TIMEOUT_MS = 10 * 60 * 1000;

// Live status footer for the v2 forwarding onboarding step. Replaces the bare
// "Continue" button with a listening indicator driven by the preview payload,
// plus a quiet skip link so the user is never trapped on this screen.
export const ForwardingPreviewStatus = ({
	preview,
	isCompleting,
	onConfirm,
	onSkip,
}: ForwardingPreviewStatusProps) => {
	const isListening =
		preview.state === "waiting" || preview.state === "processing";
	const [isTakingLong, setIsTakingLong] = useState(false);
	const lastTrackedStateRef = useRef<ForwardingPreview["state"] | null>(null);

	// One event per distinct state so the funnel can see how far the preview
	// got (and where it stalled), deduped against reactive re-renders of the
	// same state. A state that recurs after leaving (noResult -> processing ->
	// noResult) is a real second pass and is tracked again.
	useEffect(() => {
		if (lastTrackedStateRef.current === preview.state) return;
		lastTrackedStateRef.current = preview.state;
		trackEvent("forwarding_preview_state_reached", {
			state: preview.state,
			...(preview.state === "ready"
				? { candidateCount: preview.candidateCount }
				: {}),
		});
	}, [preview]);

	// One continuous timer across waiting -> processing: the boolean dependency
	// stays true through that transition, so the timer isn't reset. Leaving the
	// listening pair clears it; re-entering (e.g. noResult -> processing when a
	// new email arrives) starts it fresh.
	useEffect(() => {
		if (!isListening) {
			setIsTakingLong(false);
			return;
		}
		const timer = setTimeout(() => setIsTakingLong(true), SOFT_TIMEOUT_MS);
		return () => clearTimeout(timer);
	}, [isListening]);

	if (preview.state === "ready") {
		const label = preview.candidateCount === 1 ? "thing" : "things";
		return (
			<View className="px-6 pt-3 gap-3">
				<Text className="text-espresso font-body-medium text-[15px] leading-[22px] text-center">
					{`Solenne found ${preview.candidateCount} ${label} in your email.`}
				</Text>
				<Button isLoading={isCompleting} onPress={onConfirm} size="lg">
					Review what we found
				</Button>
			</View>
		);
	}

	const message =
		preview.state === "waiting"
			? "Watching for your first email…"
			: preview.state === "processing"
				? "Your email arrived — Solenne is reading it…"
				: preview.state === "noResult"
					? "We read it but didn't find dates, deadlines, or to-dos — try a permission slip, fee notice, or event invite."
					: "Something went wrong reading that email — please forward it again.";
	const subject = preview.state === "processing" ? preview.subject : undefined;

	return (
		<View className="px-6 pt-3 gap-3">
			<View className="flex-row items-start gap-2.5">
				{isListening ? (
					<ActivityIndicator size="small" color={solenneColors.sageDark} />
				) : null}
				<View className="flex-1 gap-1">
					<Text className="text-espresso-75 font-body text-[14px] leading-[20px]">
						{message}
					</Text>
					{subject ? (
						<Text
							className="text-espresso-50 font-body text-[13px] leading-[18px]"
							numberOfLines={1}
						>
							{`“${subject}”`}
						</Text>
					) : null}
				</View>
			</View>
			{isListening && isTakingLong ? (
				<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
					Taking longer than usual? We'll email you the moment it's ready.
				</Text>
			) : null}
			<Pressable
				accessibilityLabel="Skip waiting and finish setup later"
				accessibilityRole="button"
				disabled={isCompleting}
				hitSlop={12}
				onPress={onSkip}
				className="items-center py-1"
			>
				<Text className="text-espresso-50 font-body-medium text-[14px] leading-[20px]">
					I'll do this later
				</Text>
			</Pressable>
		</View>
	);
};
