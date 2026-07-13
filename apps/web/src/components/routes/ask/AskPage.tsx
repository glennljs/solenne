import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { BillingWriteBlockReason } from "@solenne/constants";
import { EmptyState, LoadingState } from "@solenne/ui";
import { useAction, useMutation } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { AIShimmerText } from "@/components/AIShimmerText";
import { BillingWritePromptDialog } from "@/components/billing/BillingWritePromptDialog";
import { usePlanningWriteGate } from "@/components/billing/usePlanningWriteGate";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { KidTagsProvider } from "@/lib/kidTags";
import { log } from "@/lib/logger";
import { AskTranscript } from "./AskTranscript";

type SendResult =
	| { status: "ok" }
	| {
			status: "capped";
			meter: { remainingUnits: number | "unlimited" };
			reason: BillingWriteBlockReason | "usage_limit";
	  }
	| { status: "error"; code: string };

// "Ask" — the conversational assistant (PRD §9.3). One private thread per user,
// acting on their active household. Reads answer inline; writes surface as
// confirmable proposal cards inside the transcript.
export function AskPage() {
	const household = useQuery(api.households.getCurrentHousehold);
	const threads = useQuery(api.assistant.listThreads);
	const createThread = useMutation(api.assistant.createThread);
	const deleteThread = useMutation(api.assistant.deleteThread);
	const sendMessage = useAction(api.assistant.sendMessage);
	const writeGate = usePlanningWriteGate(household?._id);

	const [threadId, setThreadId] = useState<Id<"assistantThreads"> | null>(null);
	const [sending, setSending] = useState(false);
	const [clearing, setClearing] = useState(false);
	const [notice, setNotice] = useState<string | null>(null);
	const creatingRef = useRef(false);
	const clearedThreadIdRef = useRef<Id<"assistantThreads"> | null>(null);

	// Ensure exactly one thread exists, then select it. createThread is idempotent
	// server-side (one thread per user+household), so this never duplicates.
	useEffect(() => {
		if (threadId !== null || threads === undefined) return;
		const availableThreads =
			clearedThreadIdRef.current === null
				? threads
				: threads.filter((thread) => thread._id !== clearedThreadIdRef.current);
		if (availableThreads.length > 0) {
			clearedThreadIdRef.current = null;
			setThreadId(availableThreads[0]._id);
			return;
		}
		if (creatingRef.current) return;
		creatingRef.current = true;
		void createThread({})
			.then((id) => {
				clearedThreadIdRef.current = null;
				creatingRef.current = false;
				setThreadId(id);
			})
			.catch((err) => {
				creatingRef.current = false;
				log.error("createThread failed", {
					error: err instanceof Error ? err.message : String(err),
				});
			});
	}, [createThread, threadId, threads]);

	const handleSend = async (text: string) => {
		if (threadId === null || sending) return;
		if (!writeGate.ensureCanWrite("ask_message")) return;
		setSending(true);
		setNotice(null);
		try {
			const res = (await sendMessage({
				threadId,
				text,
				requestId: crypto.randomUUID(),
			})) as SendResult;
			if (res.status === "capped") {
				if (res.reason === "usage_limit") {
					setNotice(
						res.meter.remainingUnits === "unlimited"
							? "You've reached your AI usage limit for now."
							: `You've reached your AI usage limit for now (${res.meter.remainingUnits} left).`,
					);
				} else {
					writeGate.showPrompt(res.reason, "ask_message");
				}
			} else if (res.status === "error") {
				setNotice(
					res.code === "empty_input"
						? "Type a message first."
						: "Something went wrong — try again.",
				);
			}
		} catch (err) {
			log.error("sendMessage failed", {
				error: err instanceof Error ? err.message : String(err),
			});
			setNotice("Something went wrong — try again.");
		} finally {
			setSending(false);
		}
	};

	const handleClearChat = async () => {
		if (threadId === null || sending || clearing) return;
		const confirmed = window.confirm(
			"Clear this conversation? This removes chat history and pending proposals, but it won't change saved items.",
		);
		if (!confirmed) return;

		const clearingThreadId = threadId;
		setClearing(true);
		setNotice(null);
		try {
			clearedThreadIdRef.current = clearingThreadId;
			await deleteThread({ threadId: clearingThreadId });
			creatingRef.current = true;
			setThreadId(null);
			const nextThreadId = await createThread({});
			clearedThreadIdRef.current = null;
			setThreadId(nextThreadId);
		} catch (err) {
			log.error("deleteThread failed", {
				error: err instanceof Error ? err.message : String(err),
			});
			setThreadId((currentThreadId) =>
				currentThreadId === clearingThreadId ? null : currentThreadId,
			);
			setNotice("Couldn't clear chat — try again.");
		} finally {
			creatingRef.current = false;
			setClearing(false);
		}
	};

	if (household === undefined) {
		return <LoadingState fullScreen label="Loading" />;
	}
	if (household === null) {
		return (
			<EmptyState
				description="Create or join a household to start using Sol."
				title="No active household"
			/>
		);
	}

	// Full-bleed panel: the Ask surface fills the content region (minus the shell
	// chrome) with no page header. Clear chat moves into the transcript's own top
	// bar, where there's actually a conversation to clear.
	return (
		// Kid tags feed proposal-card chips, diff labels, and the edit drawer's
		// kid picker.
		<KidTagsProvider householdId={household._id}>
			<div className="flex h-[calc(100dvh-6.5rem)] w-full flex-col">
				<div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-oat bg-surface">
					{threadId === null ? (
						<AskStartingState />
					) : (
						<AskTranscript
							threadId={threadId}
							householdId={household._id}
							sending={sending || clearing}
							clearing={clearing}
							notice={notice}
							onSend={(text) => void handleSend(text)}
							onClearChat={() => void handleClearChat()}
						/>
					)}
				</div>
				<BillingWritePromptDialog
					prompt={writeGate.prompt}
					onClose={writeGate.closePrompt}
					onCta={writeGate.openBilling}
				/>
			</div>
		</KidTagsProvider>
	);
}

const AskStartingState = () => (
	<div
		aria-live="polite"
		className="flex flex-1 items-center justify-center px-4 py-10"
		role="status"
	>
		<span className="inline-flex items-center gap-2 rounded-full bg-oat-light px-4 py-2 text-sm text-espresso-75">
			<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sage" />
			<AIShimmerText>Starting a conversation…</AIShimmerText>
		</span>
	</div>
);
