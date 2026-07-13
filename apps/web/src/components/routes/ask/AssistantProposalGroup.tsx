import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "convex/react";
import {
	ArrowRight,
	Check,
	CheckCheck,
	ListPlus,
	type LucideIcon,
	Pencil,
	RefreshCw,
	Trash2,
	UserCog,
	X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { BillingWritePromptDialog } from "@/components/billing/BillingWritePromptDialog";
import { usePlanningWriteGate } from "@/components/billing/usePlanningWriteGate";
import {
	getDraftDateLabel,
	type QuickCreateDraft,
} from "@/components/planning/quickCreateShared";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { log } from "@/lib/logger";
import {
	type AssistantProposal,
	type OwnerNameResolver,
	type ProposalKind,
	proposalDiffRows,
	proposalKindLabel,
	proposalSummary,
} from "./askShared";
import { ProposalEditDrawer } from "./ProposalEditDrawer";

const KIND_ICONS: Record<ProposalKind, LucideIcon> = {
	createItems: ListPlus,
	updateItem: Pencil,
	setStatus: RefreshCw,
	assign: UserCog,
	dismiss: Trash2,
	bulkItemAction: RefreshCw,
	restoreItems: RefreshCw,
};

const capitalize = (value: string): string =>
	value.length === 0 ? value : value[0].toUpperCase() + value.slice(1);

// Several pending proposals from a single turn, combined into ONE card with
// inline per-proposal Confirm / Edit / Reject plus bulk "Confirm all" /
// "Reject all" (PRD §9.3). Used when the assistant queued more than one write in
// a turn; a lone proposal still renders as the dedicated AssistantProposalCard.
// Backend writes are untouched — each row drives the same confirmProposal /
// rejectProposal mutations, and applied/rejected rows drop out as the pending
// query refreshes.
export const AssistantProposalGroup = ({
	proposals,
	householdId,
}: {
	proposals: AssistantProposal[];
	householdId: Id<"households">;
}) => {
	const confirmProposal = useMutation(api.assistant.confirmProposal);
	const rejectProposal = useMutation(api.assistant.rejectProposal);
	const writeGate = usePlanningWriteGate(householdId);

	// Only proposals that may reference an owner need member names for diff labels.
	const needsOwnerNames = proposals.some(
		(proposal) =>
			proposal.kind === "updateItem" ||
			proposal.kind === "assign" ||
			proposal.kind === "bulkItemAction",
	);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		needsOwnerNames ? { householdId } : "skip",
	);
	const resolveOwnerName = useMemo<OwnerNameResolver>(() => {
		const byId = new Map<string, string>();
		for (const entry of members ?? []) {
			byId.set(entry.user._id, entry.user.name ?? entry.user.email ?? "");
		}
		return (ownerUserId) => {
			if (!ownerUserId) return null;
			const name = byId.get(ownerUserId);
			return name && name.length > 0 ? name : null;
		};
	}, [members]);

	// Per-row pending mutation; a turn-wide bulk action; and per-row errors.
	const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
	const [bulkBusy, setBulkBusy] = useState<null | "confirm" | "reject">(null);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [editingId, setEditingId] = useState<string | null>(null);

	const anyBusy = bulkBusy !== null || busyIds.size > 0;

	const markBusy = (id: string, busy: boolean) =>
		setBusyIds((current) => {
			const next = new Set(current);
			if (busy) next.add(id);
			else next.delete(id);
			return next;
		});
	const setRowError = (id: string, message: string | null) =>
		setErrors((current) => {
			if (message === null) {
				if (!(id in current)) return current;
				const { [id]: _removed, ...rest } = current;
				return rest;
			}
			return { ...current, [id]: message };
		});

	const confirmOne = async (
		proposal: AssistantProposal,
		editedPayload?: { drafts: QuickCreateDraft[] },
	): Promise<boolean> => {
		if (!writeGate.ensureCanWrite("confirm_assistant_proposal")) return false;
		markBusy(proposal._id, true);
		setRowError(proposal._id, null);
		try {
			const res = await confirmProposal({
				proposalId: proposal._id,
				...(editedPayload ? { editedPayload } : {}),
			});
			if (res.status === "applied" || res.status === "rejected") {
				// Row leaves the pending list on the next query tick — the backend
				// also posts the "Done…" acknowledgement into the transcript.
				if (editingId === proposal._id) setEditingId(null);
				return true;
			}
			setRowError(
				proposal._id,
				`This change ${res.status}. Ask again to retry.`,
			);
			return false;
		} catch (err) {
			log.error("confirmProposal failed", {
				error: err instanceof Error ? err.message : String(err),
			});
			if (!writeGate.handleWriteError(err, "confirm_assistant_proposal")) {
				setRowError(proposal._id, "Couldn't apply that — try again.");
			}
			return false;
		} finally {
			markBusy(proposal._id, false);
		}
	};

	const rejectOne = async (proposal: AssistantProposal): Promise<boolean> => {
		markBusy(proposal._id, true);
		setRowError(proposal._id, null);
		try {
			await rejectProposal({ proposalId: proposal._id });
			return true;
		} catch (err) {
			log.error("rejectProposal failed", {
				error: err instanceof Error ? err.message : String(err),
			});
			setRowError(proposal._id, "Couldn't dismiss that — try again.");
			return false;
		} finally {
			markBusy(proposal._id, false);
		}
	};

	const runBulk = async (mode: "confirm" | "reject") => {
		if (
			mode === "confirm" &&
			!writeGate.ensureCanWrite("confirm_assistant_proposals")
		) {
			return;
		}
		setBulkBusy(mode);
		// Snapshot the current batch — rows drop out as the pending query refreshes.
		const snapshot = [...proposals];
		for (const proposal of snapshot) {
			if (mode === "confirm") await confirmOne(proposal);
			else await rejectOne(proposal);
		}
		setBulkBusy(null);
	};

	return (
		<>
			<div className="overflow-hidden rounded-2xl border border-sage/30 bg-surface shadow-sm">
				<div className="flex items-start gap-3 border-b border-oat-light bg-sage/[0.04] px-4 py-3">
					<span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage/12 text-sage-dark">
						<CheckCheck className="h-4 w-4" />
					</span>
					<div className="min-w-0 flex-1">
						<p className="m-0 text-[0.7rem] font-medium uppercase tracking-wide text-espresso-50">
							{proposals.length} changes to review
						</p>
						<p className="m-0 text-sm font-semibold leading-snug text-espresso">
							Confirm the ones you want, or handle them all at once.
						</p>
					</div>
				</div>

				<ul className="m-0 list-none divide-y divide-oat-light p-0">
					{proposals.map((proposal) => {
						const Icon = KIND_ICONS[proposal.kind];
						const summary = proposalSummary(proposal);
						const rowBusy = busyIds.has(proposal._id);
						const canEdit = proposal.kind === "createItems";
						const drafts: QuickCreateDraft[] =
							proposal.kind === "createItems" &&
							Array.isArray(proposal.payload?.drafts)
								? proposal.payload.drafts
								: [];
						const diffRows = proposalDiffRows(proposal, resolveOwnerName);
						const rowError = errors[proposal._id];
						return (
							<li key={proposal._id} className="px-4 py-3">
								<div className="flex items-start gap-3">
									<span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage/10 text-sage-dark">
										<Icon className="h-3.5 w-3.5" />
									</span>
									<div className="min-w-0 flex-1">
										<p className="m-0 text-[0.65rem] font-medium uppercase tracking-wide text-espresso-50">
											{proposalKindLabel(proposal.kind)}
										</p>
										<p className="m-0 text-sm font-semibold leading-snug text-espresso">
											{summary}
										</p>

										{drafts.length > 0 ? (
											<ul className="m-0 mt-2 list-none space-y-1 p-0">
												{drafts.map((draft, index) => {
													const dateLabel = getDraftDateLabel(draft);
													return (
														<li
															// biome-ignore lint/suspicious/noArrayIndexKey: drafts are a stable parse snapshot
															key={index}
															className="rounded-lg border border-oat-light bg-oat-light/40 px-2.5 py-1.5"
														>
															<p className="m-0 truncate text-xs font-medium text-espresso">
																{draft.title}
															</p>
															{dateLabel || draft.type ? (
																<p className="m-0 mt-0.5 flex items-center gap-1.5 text-[0.7rem] text-espresso-50">
																	{dateLabel ? <span>{dateLabel}</span> : null}
																	{dateLabel && draft.type ? (
																		<span aria-hidden>·</span>
																	) : null}
																	{draft.type ? (
																		<span>{capitalize(draft.type)}</span>
																	) : null}
																</p>
															) : null}
														</li>
													);
												})}
											</ul>
										) : null}

										{diffRows.length > 0 ? (
											<dl className="m-0 mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
												{diffRows.map((row) => (
													<div key={row.key} className="contents">
														<dt className="pt-px font-medium text-espresso-50">
															{row.label}
														</dt>
														<dd className="m-0 flex flex-wrap items-center gap-1.5">
															<span className="text-espresso-50 line-through decoration-espresso-50/40">
																{row.before}
															</span>
															<ArrowRight className="h-3 w-3 shrink-0 text-espresso-50/60" />
															<span className="font-medium text-espresso">
																{row.after}
															</span>
														</dd>
													</div>
												))}
											</dl>
										) : null}

										{rowError ? (
											<p
												role="alert"
												className="m-0 mt-2 text-xs text-type-deadline"
											>
												{rowError}
											</p>
										) : null}

										<div className="mt-2 flex items-center gap-1.5">
											<button
												type="button"
												disabled={anyBusy}
												aria-label={`Confirm ${summary}`}
												onClick={() => void confirmOne(proposal)}
												className="inline-flex items-center gap-1 rounded-full border-none bg-sage px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
											>
												<Check className="h-3.5 w-3.5" />
												Confirm
											</button>
											{canEdit ? (
												<button
													type="button"
													disabled={anyBusy}
													aria-label={`Edit ${summary}`}
													onClick={() => setEditingId(proposal._id)}
													className="inline-flex items-center gap-1 rounded-full border-none bg-oat-light px-2.5 py-1 text-xs font-medium text-espresso-75 transition-colors hover:bg-oat hover:text-espresso disabled:cursor-not-allowed disabled:opacity-50"
												>
													<Pencil className="h-3.5 w-3.5" />
													Edit
												</button>
											) : null}
											<button
												type="button"
												disabled={anyBusy}
												aria-label={`Reject ${summary}`}
												onClick={() => void rejectOne(proposal)}
												className="ml-auto inline-flex items-center gap-1 rounded-full border-none bg-transparent px-2.5 py-1 text-xs font-medium text-espresso-50 transition-colors hover:text-type-deadline disabled:cursor-not-allowed disabled:opacity-50"
											>
												<X className="h-3.5 w-3.5" />
												Reject
											</button>
											{rowBusy ? (
												<span className="sr-only" role="status">
													Working…
												</span>
											) : null}
										</div>
									</div>
								</div>

								{canEdit ? (
									<ProposalEditDrawer
										proposal={proposal}
										open={editingId === proposal._id}
										busy={rowBusy}
										onOpenChange={(open) =>
											setEditingId(open ? proposal._id : null)
										}
										onConfirm={(editedPayload) =>
											void confirmOne(proposal, editedPayload)
										}
									/>
								) : null}
							</li>
						);
					})}
				</ul>

				<div className="flex items-center gap-1.5 border-t border-oat-light bg-oat-light/30 px-4 py-2.5">
					<button
						type="button"
						disabled={anyBusy}
						onClick={() => void runBulk("confirm")}
						className="inline-flex items-center gap-1.5 rounded-full border-none bg-sage px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
					>
						<CheckCheck className="h-3.5 w-3.5" />
						{bulkBusy === "confirm" ? "Confirming…" : "Confirm all"}
					</button>
					<button
						type="button"
						disabled={anyBusy}
						onClick={() => void runBulk("reject")}
						className="ml-auto inline-flex items-center gap-1.5 rounded-full border-none bg-transparent px-3 py-1.5 text-xs font-medium text-espresso-50 transition-colors hover:text-type-deadline disabled:cursor-not-allowed disabled:opacity-50"
					>
						<X className="h-3.5 w-3.5" />
						{bulkBusy === "reject" ? "Rejecting…" : "Reject all"}
					</button>
				</div>
			</div>
			<BillingWritePromptDialog
				prompt={writeGate.prompt}
				onClose={writeGate.closePrompt}
				onCta={writeGate.openBilling}
			/>
		</>
	);
};
