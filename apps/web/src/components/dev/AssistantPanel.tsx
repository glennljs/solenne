import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
	Badge,
	Button,
	Label,
	SectionHeader,
	StatusPill,
	Textarea,
} from "@solenne/ui";
import {
	useAction,
	useMutation,
	usePaginatedQuery,
	useQuery,
} from "convex/react";
import { useEffect, useState } from "react";
import { formatTimestamp, JsonBlock, newRequestId } from "./devShared";

type SendResult = Awaited<
	ReturnType<ReturnType<typeof useAction<typeof api.assistant.sendMessage>>>
>;
type Proposal = NonNullable<
	ReturnType<typeof useQuery<typeof api.assistant.listPendingProposals>>
>[number];

export function AssistantPanel({
	householdId: _householdId,
}: {
	householdId: Id<"households">;
}) {
	const threads = useQuery(api.assistant.listThreads);
	const createThread = useMutation(api.assistant.createThread);
	const deleteThread = useMutation(api.assistant.deleteThread);
	const sendMessage = useAction(api.assistant.sendMessage);

	const [threadId, setThreadId] = useState<Id<"assistantThreads"> | null>(null);
	const [notice, setNotice] = useState<string | null>(null);

	// Auto-select the first existing thread once threads load.
	useEffect(() => {
		if (threadId === null && threads && threads.length > 0) {
			setThreadId(threads[0]._id);
		}
	}, [threadId, threads]);

	// The backend allows exactly one thread per user+household (createThread is
	// idempotent), so this ensures-and-selects rather than creating duplicates.
	const handleEnsureThread = async () => {
		setNotice(null);
		try {
			const existedBefore = (threads?.length ?? 0) > 0;
			const id = await createThread({});
			setThreadId(id);
			setNotice(
				existedBefore
					? "Reused existing thread (one per household)."
					: "Created thread.",
			);
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			setNotice(`Failed: ${message}`);
			console.error("[dev] createThread threw", err);
		}
	};

	const handleClearThread = async () => {
		if (threadId === null) return;
		setNotice(null);
		try {
			await deleteThread({ threadId });
			setThreadId(null);
			setNotice("Cleared thread (messages, proposals, turns removed).");
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			setNotice(`Failed: ${message}`);
			console.error("[dev] deleteThread threw", err);
		}
	};

	return (
		<div className="space-y-4">
			<SectionHeader
				description="thread → sendMessage → confirm/reject proposals"
				title="Assistant (PRD C)"
			/>

			<div className="flex flex-wrap items-center gap-3">
				{threads && threads.length > 0 ? (
					<select
						className="su-input max-w-xs"
						onChange={(e) =>
							setThreadId(e.target.value as Id<"assistantThreads">)
						}
						value={threadId ?? ""}
					>
						{threads.map((t) => (
							<option key={t._id} value={t._id}>
								{t.title} ({t._id.slice(-6)})
							</option>
						))}
					</select>
				) : (
					<span className="text-sm text-espresso-50">No threads yet.</span>
				)}
				<Button onClick={handleEnsureThread} size="sm" variant="secondary">
					Ensure thread
				</Button>
				<Button
					disabled={threadId === null}
					onClick={handleClearThread}
					size="sm"
					variant="dangerGhost"
				>
					Clear thread
				</Button>
			</div>

			{notice ? <p className="text-xs text-espresso-75">{notice}</p> : null}

			{threadId ? (
				<ThreadView
					householdId={_householdId}
					send={sendMessage}
					threadId={threadId}
				/>
			) : (
				<p className="text-sm text-espresso-50">
					Create or select a thread to start.
				</p>
			)}
		</div>
	);
}

function ThreadView({
	threadId,
	send,
}: {
	householdId: Id<"households">;
	threadId: Id<"assistantThreads">;
	send: ReturnType<typeof useAction<typeof api.assistant.sendMessage>>;
}) {
	const messages = usePaginatedQuery(
		api.assistant.listMessages,
		{ threadId },
		{ initialNumItems: 50 },
	);
	const proposals = useQuery(api.assistant.listPendingProposals, { threadId });

	const [text, setText] = useState("what's due this week?");
	const [sending, setSending] = useState(false);
	const [lastResult, setLastResult] = useState<SendResult | null>(null);

	const handleSend = async () => {
		setSending(true);
		try {
			const res = await send({ threadId, text, requestId: newRequestId() });
			setLastResult(res);
			if (res.status === "ok") setText("");
		} catch (err) {
			console.error("[dev] sendMessage threw", err);
		} finally {
			setSending(false);
		}
	};

	// Agent returns newest-first; show oldest-first for a natural transcript.
	const ordered = [...messages.results].reverse();

	return (
		<div className="space-y-4">
			<div className="max-h-72 space-y-2 overflow-auto rounded-lg border border-oat bg-surface p-3">
				{ordered.length === 0 ? (
					<p className="text-sm text-espresso-50">No messages yet.</p>
				) : (
					ordered.map((m) => (
						<div className="text-sm" key={m._id}>
							<span className="font-medium text-espresso-75">
								{m.message?.role ?? "?"}:
							</span>{" "}
							<span className="whitespace-pre-wrap text-espresso">
								{m.text || "(no text)"}
							</span>
						</div>
					))
				)}
				{messages.status === "CanLoadMore" ? (
					<Button
						onClick={() => messages.loadMore(50)}
						size="sm"
						variant="ghost"
					>
						Load older
					</Button>
				) : null}
			</div>

			<div className="space-y-2">
				<Label htmlFor="asst-text">Message</Label>
				<Textarea
					id="asst-text"
					onChange={(e) => setText(e.target.value)}
					rows={2}
					value={text}
				/>
				<Button disabled={sending} onClick={handleSend}>
					{sending ? "Sending…" : "Send"}
				</Button>
			</div>

			{lastResult?.status === "capped" ? (
				<StatusPill tone="danger">
					Capped — remaining {String(lastResult.meter.remainingUnits)}
				</StatusPill>
			) : null}
			{lastResult?.status === "error" ? (
				<StatusPill tone="danger">Error — {lastResult.code}</StatusPill>
			) : null}

			<div className="space-y-2">
				<SectionHeader
					count={proposals?.length ?? 0}
					size="md"
					title="Pending proposals"
				/>
				{proposals && proposals.length > 0 ? (
					proposals.map((p) => <ProposalCard key={p._id} proposal={p} />)
				) : (
					<p className="text-sm text-espresso-50">None pending.</p>
				)}
			</div>

			{lastResult ? (
				<JsonBlock label="Raw sendMessage result" value={lastResult} />
			) : null}
		</div>
	);
}

function ProposalCard({ proposal }: { proposal: Proposal }) {
	const confirmProposal = useMutation(api.assistant.confirmProposal);
	const rejectProposal = useMutation(api.assistant.rejectProposal);

	const [editJson, setEditJson] = useState(
		JSON.stringify(proposal.payload, null, 2),
	);
	const [showEdit, setShowEdit] = useState(false);
	const [outcome, setOutcome] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	const handleConfirm = async () => {
		setBusy(true);
		try {
			let editedPayload: unknown;
			if (showEdit) {
				try {
					editedPayload = JSON.parse(editJson);
				} catch {
					setOutcome("invalid edited JSON");
					setBusy(false);
					return;
				}
			}
			const res = await confirmProposal({
				proposalId: proposal._id,
				...(showEdit ? { editedPayload } : {}),
			});
			setOutcome(
				`${res.status}${res.resultItemIds.length ? ` → ${res.resultItemIds.join(", ")}` : ""}`,
			);
		} catch (err) {
			setOutcome("confirm failed");
			console.error("[dev] confirmProposal threw", err);
		} finally {
			setBusy(false);
		}
	};

	const handleReject = async () => {
		setBusy(true);
		try {
			const res = await rejectProposal({ proposalId: proposal._id });
			setOutcome(res.status);
		} catch (err) {
			setOutcome("reject failed");
			console.error("[dev] rejectProposal threw", err);
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className="space-y-2 rounded-lg border border-oat bg-surface p-3">
			<div className="flex flex-wrap items-center gap-2">
				<Badge tone="warning">{proposal.kind}</Badge>
				{proposal.targetItemId ? (
					<Badge>target: {proposal.targetItemId.slice(-6)}</Badge>
				) : null}
				<span className="text-xs text-espresso-50">
					expires {formatTimestamp(proposal.expiresAt)}
				</span>
			</div>

			<JsonBlock label="payload" value={proposal.payload} />
			{proposal.diff ? <JsonBlock label="diff" value={proposal.diff} /> : null}

			<label className="flex items-center gap-2 text-xs text-espresso-75">
				<input
					checked={showEdit}
					onChange={(e) => setShowEdit(e.target.checked)}
					type="checkbox"
				/>
				Edit payload before confirm
			</label>
			{showEdit ? (
				<Textarea
					onChange={(e) => setEditJson(e.target.value)}
					rows={6}
					value={editJson}
				/>
			) : null}

			<div className="flex items-center gap-3">
				<Button disabled={busy} onClick={handleConfirm} size="sm">
					Confirm
				</Button>
				<Button
					disabled={busy}
					onClick={handleReject}
					size="sm"
					variant="dangerGhost"
				>
					Reject
				</Button>
				{outcome ? <StatusPill tone="neutral">{outcome}</StatusPill> : null}
			</div>
		</div>
	);
}
