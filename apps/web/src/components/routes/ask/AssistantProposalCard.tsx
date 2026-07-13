import { api } from "@convex/_generated/api";
import { useMutation } from "convex/react";
import {
	ArrowRight,
	Check,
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
import { KidTagChip } from "@/components/kids/KidTagChip";
import {
	getDraftDateLabel,
	getDraftRecurrenceLabel,
	type QuickCreateDraft,
} from "@/components/planning/quickCreateShared";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { useKidTags } from "@/lib/kidTags";
import { log } from "@/lib/logger";
import {
	type AssistantProposal,
	type OwnerNameResolver,
	type ProposalKind,
	proposalAppliedAcknowledgement,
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

// A single pending write proposal, rendered inline under the assistant turn.
// Confirm / Edit / Reject (PRD §9.3). Edit-before-confirm is offered for
// createItems in v1; other kinds are confirmed or rejected as-is.
export const AssistantProposalCard = ({
	proposal,
	onApplied,
}: {
	proposal: AssistantProposal;
	onApplied?: (acknowledgement: {
		proposalId: string;
		message: string;
	}) => void;
}) => {
	const confirmProposal = useMutation(api.assistant.confirmProposal);
	const rejectProposal = useMutation(api.assistant.rejectProposal);
	const writeGate = usePlanningWriteGate(proposal.householdId);

	const [busy, setBusy] = useState(false);
	const [outcome, setOutcome] = useState<
		| { status: "applied"; message: string; externalAcknowledgement: boolean }
		| { status: "rejected" }
		| null
	>(null);
	const [error, setError] = useState<string | null>(null);
	const [editing, setEditing] = useState(false);

	const canEdit = proposal.kind === "createItems";
	// Only proposals that may reference an owner need member names for diff labels.
	const needsOwnerNames =
		proposal.kind === "updateItem" ||
		proposal.kind === "assign" ||
		proposal.kind === "bulkItemAction";
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		needsOwnerNames ? { householdId: proposal.householdId } : "skip",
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

	const { kidById } = useKidTags();
	const diffRows = proposalDiffRows(proposal, resolveOwnerName, (kidId) =>
		kidId ? (kidById.get(kidId)?.name ?? null) : null,
	);
	const drafts: QuickCreateDraft[] =
		proposal.kind === "createItems" && Array.isArray(proposal.payload?.drafts)
			? proposal.payload.drafts
			: [];
	const Icon = KIND_ICONS[proposal.kind];

	const handleConfirm = async (editedPayload?: {
		drafts: QuickCreateDraft[];
	}) => {
		if (!writeGate.ensureCanWrite("confirm_assistant_proposal")) return;
		setBusy(true);
		setError(null);
		try {
			const res = await confirmProposal({
				proposalId: proposal._id,
				...(editedPayload ? { editedPayload } : {}),
			});
			if (res.status === "applied") {
				const message = proposalAppliedAcknowledgement(
					proposal,
					res.resultItemIds?.length ?? 0,
					editedPayload,
				);
				setOutcome({
					status: "applied",
					message,
					externalAcknowledgement: Boolean(onApplied),
				});
				onApplied?.({ proposalId: proposal._id, message });
				setEditing(false);
			} else if (res.status === "rejected") {
				setOutcome({ status: "rejected" });
			} else {
				setError(`This change ${res.status}. Ask again to retry.`);
			}
		} catch (err) {
			log.error("confirmProposal failed", {
				error: err instanceof Error ? err.message : String(err),
			});
			if (!writeGate.handleWriteError(err, "confirm_assistant_proposal")) {
				setError("Couldn't apply that — try again.");
			}
		} finally {
			setBusy(false);
		}
	};

	const handleReject = async () => {
		setBusy(true);
		setError(null);
		try {
			await rejectProposal({ proposalId: proposal._id });
			setOutcome({ status: "rejected" });
		} catch (err) {
			log.error("rejectProposal failed", {
				error: err instanceof Error ? err.message : String(err),
			});
			setError("Couldn't dismiss that — try again.");
		} finally {
			setBusy(false);
		}
	};

	if (outcome) {
		return (
			<div className="space-y-2">
				<div className="flex items-center gap-2 rounded-xl border border-oat bg-surface px-3.5 py-2.5 text-xs text-espresso-50">
					{outcome.status === "applied" ? (
						<>
							<span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage/15 text-sage-dark">
								<Check className="h-3 w-3" />
							</span>
							<span>{proposalSummary(proposal)} — applied.</span>
						</>
					) : (
						<>
							<span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-oat-light">
								<X className="h-3 w-3" />
							</span>
							<span>Dismissed.</span>
						</>
					)}
				</div>
				{outcome.status === "applied" && !outcome.externalAcknowledgement ? (
					<div className="flex justify-start">
						<div className="max-w-[85%] rounded-2xl bg-oat-light px-3.5 py-2 text-sm text-espresso">
							{outcome.message}
						</div>
					</div>
				) : null}
			</div>
		);
	}

	return (
		<>
			<div className="overflow-hidden rounded-2xl border border-sage/30 bg-surface shadow-sm">
				{/* Header: what Sol wants to do, in plain language. */}
				<div className="flex items-start gap-3 border-b border-oat-light bg-sage/[0.04] px-4 py-3">
					<span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage/12 text-sage-dark">
						<Icon className="h-4 w-4" />
					</span>
					<div className="min-w-0 flex-1">
						<p className="m-0 text-[0.7rem] font-medium uppercase tracking-wide text-espresso-50">
							{proposalKindLabel(proposal.kind)}
						</p>
						<p className="m-0 text-sm font-semibold leading-snug text-espresso">
							{proposalSummary(proposal)}
						</p>
					</div>
				</div>

				<div className="space-y-3 px-4 py-3">
					{/* createItems: preview each item being added. */}
					{drafts.length > 0 ? (
						<ul className="m-0 list-none space-y-1.5 p-0">
							{drafts.map((draft, index) => {
								const dateLabel = getDraftDateLabel(draft);
								const repeatLabel = getDraftRecurrenceLabel(draft);
								const kid = draft.kidId ? kidById.get(draft.kidId) : undefined;
								return (
									<li
										// biome-ignore lint/suspicious/noArrayIndexKey: drafts are a stable parse snapshot
										key={index}
										className="rounded-lg border border-oat-light bg-oat-light/40 px-3 py-2"
									>
										<div className="flex items-center justify-between gap-2">
											<p className="m-0 min-w-0 flex-1 truncate text-sm font-medium text-espresso">
												{draft.title}
											</p>
											{kid ? <KidTagChip kid={kid} /> : null}
										</div>
										{dateLabel || repeatLabel || draft.type ? (
											<p className="m-0 mt-0.5 flex items-center gap-1.5 text-xs text-espresso-50">
												{dateLabel ? <span>{dateLabel}</span> : null}
												{dateLabel && repeatLabel ? (
													<span aria-hidden>·</span>
												) : null}
												{repeatLabel ? <span>{repeatLabel}</span> : null}
												{(dateLabel || repeatLabel) && draft.type ? (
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

					{/* updateItem / assign: only the fields that actually change. */}
					{diffRows.length > 0 ? (
						<dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
							{diffRows.map((row) => (
								<div key={row.key} className="contents">
									<dt className="pt-px text-xs font-medium text-espresso-50">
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

					{error ? (
						<p role="alert" className="m-0 text-xs text-type-deadline">
							{error}
						</p>
					) : null}

					<div className="flex items-center gap-1.5 pt-2">
						<button
							type="button"
							disabled={busy}
							onClick={() => handleConfirm()}
							className="inline-flex items-center gap-1.5 rounded-full border-none bg-sage px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
						>
							<Check className="h-3.5 w-3.5" />
							Confirm
						</button>
						{canEdit ? (
							<button
								type="button"
								disabled={busy}
								onClick={() => setEditing(true)}
								className="inline-flex items-center gap-1.5 rounded-full border-none bg-oat-light px-3 py-1.5 text-xs font-medium text-espresso-75 transition-colors hover:bg-oat hover:text-espresso disabled:cursor-not-allowed disabled:opacity-50"
							>
								<Pencil className="h-3.5 w-3.5" />
								Edit
							</button>
						) : null}
						<button
							type="button"
							disabled={busy}
							onClick={handleReject}
							className="ml-auto inline-flex items-center gap-1.5 rounded-full border-none bg-transparent px-3 py-1.5 text-xs font-medium text-espresso-50 transition-colors hover:text-type-deadline disabled:cursor-not-allowed disabled:opacity-50"
						>
							<X className="h-3.5 w-3.5" />
							Reject
						</button>
					</div>
				</div>

				{canEdit ? (
					<ProposalEditDrawer
						proposal={proposal}
						open={editing}
						busy={busy}
						onOpenChange={setEditing}
						onConfirm={(editedPayload) => void handleConfirm(editedPayload)}
					/>
				) : null}
			</div>
			<BillingWritePromptDialog
				prompt={writeGate.prompt}
				onClose={writeGate.closePrompt}
				onCta={writeGate.openBilling}
			/>
		</>
	);
};
