import type { Id } from "@convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useMemo, useRef } from "react";
import {
	type NativeScrollEvent,
	type NativeSyntheticEvent,
	ScrollView,
	View,
} from "react-native";

import { api } from "@/convex/api";
import { solenneColors } from "@/design/tokens";
import { AskComposer } from "./AskComposer";
import { AskEmptyState } from "./AskEmptyState";
import { AskMarkdownMessage } from "./AskMarkdownMessage";
import { AskSuggestions } from "./AskSuggestions";
import { AskWorkingRow } from "./AskWorkingRow";
import {
	AssistantProposalCard,
	type MobileProposal,
} from "./AssistantProposalCard";
import { AssistantProposalGroup } from "./AssistantProposalGroup";

type TranscriptMessage = {
	_id: string;
	text?: string;
	message?: { role?: string };
};

type AskTranscriptProps = {
	threadId: Id<"assistantThreads">;
	householdId: Id<"households">;
	sending: boolean;
	notice: string | null;
	onSend: (text: string) => void;
};

const BOTTOM_PIN_THRESHOLD = 96;

// Scrollable conversation: user/assistant turns oldest-first, with pending write
// proposals rendered as confirmable cards and a working shimmer while a turn is in
// flight. Fresh threads show the teaching empty state instead. Backed by the
// reactive listMessagesSimple + listPendingProposals queries (no streaming hook).
export const AskTranscript = ({
	threadId,
	householdId,
	sending,
	notice,
	onSend,
}: AskTranscriptProps) => {
	const scrollRef = useRef<ScrollView>(null);
	const pinnedRef = useRef(true);

	const messagesResult = useQuery(api.assistant.listMessagesSimple, {
		threadId,
		paginationOpts: { numItems: 40, cursor: null },
	}) as { page?: TranscriptMessage[] } | undefined;
	const proposalsRaw = useQuery(api.assistant.listPendingProposals, {
		threadId,
	}) as MobileProposal[] | undefined;

	// listAgentMessages paginates newest-first; reverse for oldest-first display.
	const ordered = useMemo(() => {
		const page = messagesResult?.page ?? [];
		return [...page]
			.reverse()
			.filter((message) => (message.text ?? "").trim().length > 0);
	}, [messagesResult]);
	const pending = proposalsRaw ?? [];

	const loading = messagesResult === undefined;
	const isEmpty = !loading && ordered.length === 0 && !sending;

	const latest = ordered[ordered.length - 1];
	const latestIsAssistant = latest?.message?.role === "assistant";
	const showFollowUps =
		!sending && pending.length === 0 && latestIsAssistant && !loading;

	const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
		const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
		const distanceFromBottom =
			contentSize.height - contentOffset.y - layoutMeasurement.height;
		pinnedRef.current = distanceFromBottom <= BOTTOM_PIN_THRESHOLD;
	};

	const handleContentSizeChange = () => {
		if (pinnedRef.current) {
			scrollRef.current?.scrollToEnd({ animated: true });
		}
	};

	if (isEmpty) {
		return (
			<View className="flex-1">
				<ScrollView
					contentContainerStyle={{
						flexGrow: 1,
						justifyContent: "center",
						paddingHorizontal: 20,
						paddingVertical: 24,
					}}
					keyboardDismissMode="interactive"
					keyboardShouldPersistTaps="handled"
					showsVerticalScrollIndicator={false}
				>
					<AskEmptyState
						householdId={householdId}
						disabled={sending}
						onSubmitPrompt={onSend}
						composerSlot={
							<AskComposer
								sending={sending}
								notice={notice}
								onSubmit={onSend}
								variant="hero"
							/>
						}
					/>
				</ScrollView>
			</View>
		);
	}

	return (
		<View className="flex-1">
			<ScrollView
				ref={scrollRef}
				className="flex-1"
				contentContainerStyle={{ padding: 16, gap: 12 }}
				keyboardDismissMode="interactive"
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
				onScroll={handleScroll}
				scrollEventThrottle={64}
				onContentSizeChange={handleContentSizeChange}
			>
				{ordered.map((message) => {
					const isUser = message.message?.role === "user";
					return (
						<View
							key={message._id}
							className={`flex-row ${isUser ? "justify-end" : "justify-start"}`}
						>
							<View
								className="max-w-[85%] rounded-2xl px-3.5 py-2.5"
								style={{
									backgroundColor: isUser
										? solenneColors.sage
										: solenneColors.oatLight,
								}}
							>
								<AskMarkdownMessage
									markdown={message.text ?? ""}
									tone={isUser ? "user" : "assistant"}
								/>
							</View>
						</View>
					);
				})}

				{sending ? <AskWorkingRow /> : null}

				{pending.length === 1 ? (
					<AssistantProposalCard proposal={pending[0]} />
				) : pending.length > 1 ? (
					<AssistantProposalGroup proposals={pending} />
				) : null}

				{showFollowUps ? (
					<AskSuggestions
						householdId={householdId}
						disabled={sending}
						onPick={onSend}
						variant="inline"
					/>
				) : null}
			</ScrollView>

			<View className="border-t border-oat px-3 py-2.5">
				<AskComposer
					sending={sending}
					notice={notice}
					onSubmit={onSend}
					variant="bar"
				/>
			</View>
		</View>
	);
};
