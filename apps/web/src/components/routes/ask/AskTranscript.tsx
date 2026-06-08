import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useThreadMessages } from "@convex-dev/agent/react";
import { Button } from "@solenne/ui";
import { useQueryClient } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { Trash2 } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import {
	ASK_MESSAGES_PAGE_SIZE,
	getAskMessagesFirstPageQuery,
	getAskPendingProposalsQuery,
} from "@/lib/askPrefetch";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { AskComposer } from "./AskComposer";
import { AskEmptyState } from "./AskEmptyState";
import { AskMarkdownMessage } from "./AskMarkdownMessage";
import { AskSuggestions } from "./AskSuggestions";
import { AskWorkingRow } from "./AskWorkingRow";
import { AssistantProposalCard } from "./AssistantProposalCard";
import { AssistantProposalGroup } from "./AssistantProposalGroup";
import type { AssistantProposal } from "./askShared";

interface AskTranscriptProps {
	threadId: Id<"assistantThreads">;
	householdId: Id<"households">;
	sending: boolean;
	clearing: boolean;
	notice: string | null;
	onSend: (text: string) => void;
	onClearChat: () => void;
}

type TranscriptMessage = {
	_id: string;
	key?: string;
	text?: string;
	streaming?: boolean;
	message?: { role?: string };
};
type AskMessagesFirstPage = FunctionReturnType<
	typeof api.assistant.listMessages
>;

const BOTTOM_PIN_THRESHOLD_PX = 96;

const isNearBottom = (element: HTMLDivElement) =>
	element.scrollHeight - element.scrollTop - element.clientHeight <=
	BOTTOM_PIN_THRESHOLD_PX;

const scrollToBottom = (element: HTMLDivElement) => {
	element.scrollTop = element.scrollHeight;
};

// Scrollable conversation: assistant/user turns oldest-first, with pending write
// proposals rendered as confirmable cards. On a fresh thread it shows the
// teaching empty state instead.
export const AskTranscript = ({
	threadId,
	householdId,
	sending,
	clearing,
	notice,
	onSend,
	onClearChat,
}: AskTranscriptProps) => {
	const queryClient = useQueryClient();
	const scrollContainerRef = useRef<HTMLDivElement>(null);
	const scrolledThreadRef = useRef<Id<"assistantThreads"> | null>(null);
	const isPinnedToBottomRef = useRef(true);
	const lastContentBottomKeyRef = useRef<string | null>(null);
	const messages = useThreadMessages(
		api.assistant.listMessages,
		{ threadId },
		{ initialNumItems: ASK_MESSAGES_PAGE_SIZE, stream: true },
	);
	const proposals = useQuery(api.assistant.listPendingProposals, { threadId });

	const results = messages.results as TranscriptMessage[];
	const loading = messages.status === "LoadingFirstPage";
	const preloadedFirstPage = queryClient.getQueryData<AskMessagesFirstPage>(
		getAskMessagesFirstPageQuery(threadId).queryKey,
	);
	const preloadedResults = preloadedFirstPage?.page as
		| TranscriptMessage[]
		| undefined;
	const visibleResults: TranscriptMessage[] =
		loading && preloadedResults ? preloadedResults : results;
	const isLoadingConversation = loading && !preloadedFirstPage;
	// Once a send is in flight, leave the empty-state hero immediately rather than
	// waiting for the user message to round-trip — otherwise the working row
	// renders inside the hero for a beat before the page swaps to the transcript.
	const isEmpty =
		!isLoadingConversation && visibleResults.length === 0 && !sending;
	// Agent's streaming hook already returns oldest-first transcript order.
	const ordered = visibleResults;
	const preloadedProposals = queryClient.getQueryData<AssistantProposal[]>(
		getAskPendingProposalsQuery(threadId).queryKey,
	);
	const pending = (proposals ??
		preloadedProposals ??
		[]) as AssistantProposal[];
	const latestMessage = ordered[ordered.length - 1];
	const latestMessageBottomKey = latestMessage
		? [
				latestMessage.key ?? latestMessage._id,
				latestMessage.text?.length ?? 0,
				latestMessage.streaming ? "streaming" : "settled",
			].join("|")
		: "none";
	const hasVisibleAssistantStream = ordered.some(
		(message) =>
			message.streaming === true &&
			message.message?.role === "assistant" &&
			(message.text ?? "").trim().length > 0,
	);
	const showWorkingRow = sending && !hasVisibleAssistantStream;
	// Follow-up chips keep momentum after an answer settles — but only when the
	// turn is idle, the latest message is the assistant's, and there's no pending
	// proposal (the card is the next action in that case).
	const latestIsAssistant = latestMessage?.message?.role === "assistant";
	const showFollowUps =
		!sending && !showWorkingRow && pending.length === 0 && latestIsAssistant;
	const pendingProposalIds = pending.map((proposal) => proposal._id).join(",");
	const contentBottomKey = [
		latestMessageBottomKey,
		pendingProposalIds,
		sending ? "sending" : "idle",
		showFollowUps ? "followups" : "no-followups",
	].join(":");

	useLayoutEffect(() => {
		if (isLoadingConversation || isEmpty) return;
		const scrollContainer = scrollContainerRef.current;
		if (!scrollContainer) return;

		const isNewThread = scrolledThreadRef.current !== threadId;
		const isNewContent = lastContentBottomKeyRef.current !== contentBottomKey;
		lastContentBottomKeyRef.current = contentBottomKey;
		if (isNewThread || (isNewContent && isPinnedToBottomRef.current)) {
			scrollToBottom(scrollContainer);
			scrolledThreadRef.current = threadId;
			isPinnedToBottomRef.current = true;
		}
	}, [contentBottomKey, isEmpty, isLoadingConversation, threadId]);

	const handleTranscriptScroll = () => {
		const scrollContainer = scrollContainerRef.current;
		if (!scrollContainer) return;
		isPinnedToBottomRef.current = isNearBottom(scrollContainer);
	};

	if (isEmpty) {
		return (
			<div className="flex min-h-0 flex-1 flex-col">
				<div className="flex flex-1 items-center justify-center overflow-y-auto px-4 py-8">
					<div className="w-full">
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
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			<div className="flex shrink-0 items-center justify-end border-b border-oat px-3 py-1.5">
				<Button
					aria-label="Clear conversation with Sol"
					className="gap-1.5"
					disabled={sending || clearing}
					onClick={onClearChat}
					size="sm"
					variant="dangerGhost"
				>
					<Trash2 className="h-3.5 w-3.5" />
					{clearing ? "Clearing..." : "Clear chat"}
				</Button>
			</div>
			<div
				aria-label="Conversation with Sol"
				className="flex-1 overflow-y-auto px-4 py-4"
				onScroll={handleTranscriptScroll}
				ref={scrollContainerRef}
				role="log"
			>
				<div className="mx-auto w-full max-w-3xl space-y-3">
					{messages.status === "CanLoadMore" ? (
						<div className="flex justify-center">
							<button
								type="button"
								onClick={() => messages.loadMore(50)}
								className="rounded-full border border-oat bg-surface px-3 py-1 text-xs text-espresso-50 transition-colors hover:text-espresso"
							>
								Load earlier
							</button>
						</div>
					) : null}

					{ordered
						.filter((message) => (message.text ?? "").trim().length > 0)
						.map((message) => {
							const isUser = message.message?.role === "user";
							return (
								<div
									key={message.key ?? message._id}
									className={`flex ${isUser ? "justify-end" : "justify-start"}`}
								>
									<div
										className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
											isUser
												? "bg-sage text-white"
												: "bg-oat-light text-espresso"
										}`}
									>
										<AskMarkdownMessage
											markdown={message.text ?? ""}
											tone={isUser ? "user" : "assistant"}
										/>
									</div>
								</div>
							);
						})}

					{showWorkingRow ? <AskWorkingRow /> : null}

					{pending.length === 1 ? (
						<AssistantProposalCard proposal={pending[0]} />
					) : pending.length > 1 ? (
						<AssistantProposalGroup
							proposals={pending}
							householdId={householdId}
						/>
					) : null}

					{showFollowUps ? (
						<div className="pt-1">
							<AskSuggestions
								householdId={householdId}
								disabled={sending}
								onPick={onSend}
								variant="inline"
							/>
						</div>
					) : null}
				</div>
			</div>

			<AskComposer
				sending={sending}
				notice={notice}
				onSubmit={onSend}
				variant="bar"
			/>
		</div>
	);
};
