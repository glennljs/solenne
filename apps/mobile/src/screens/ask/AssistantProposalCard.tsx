import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import {
	type AssistantProposal,
	getDraftDateLabel,
	getDraftRecurrenceLabel,
	type OwnerNameResolver,
	type ProposalKind,
	proposalDiffRows,
	proposalKindLabel,
	proposalSummary,
	type QuickCreateDraft,
} from "@solenne/planning";
import { useMutation, useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { Text, View } from "react-native";

import { usePlanningWriteGate } from "@/billing/usePlanningWriteGate";
import { api } from "@/convex/api";
import { Button } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";
import { useKidTags } from "@/lib/kidTags";
import { KidTagChip } from "@/screens/KidTagChip";
import { useTaskNavigator } from "@/screens/useTaskNavigator";

type FeatherName = keyof typeof Feather.glyphMap;
type DraftValue = QuickCreateDraft<Id<"users">, Id<"kids">>;
type MemberEntry = {
	user: { _id: string; name?: string | null; email?: string | null };
};

// The pending-proposal shape from assistant.listPendingProposals, specialized with
// this app's branded Convex Id types so it satisfies the typed mutation/query args.
export type MobileProposal = AssistantProposal<
	Id<"assistantProposals">,
	Id<"households">,
	Id<"items">
>;

const KIND_ICON: Record<ProposalKind, FeatherName> = {
	createItems: "plus-circle",
	updateItem: "edit-2",
	setStatus: "refresh-cw",
	assign: "user-check",
	dismiss: "trash-2",
	bulkItemAction: "refresh-cw",
	restoreItems: "refresh-cw",
};

const capitalize = (value: string): string =>
	value.length === 0 ? value : value[0].toUpperCase() + value.slice(1);

const sageBorder = mixColor(solenneColors.sage, 0.32);
const sageHeader = mixColor(solenneColors.sage, 0.07);
const sageIconBg = mixColor(solenneColors.sage, 0.14);
const draftBg = mixColor(solenneColors.oatLight, 0.5);

// A single pending write proposal, rendered inline under the assistant turn.
// Confirm / Edit / Reject for all five kinds. Smart capture: high-confidence
// createItems drafts get a one-tap Add; drafts flagged requiresReview route
// through the edit sheet first. On success the card drops out (the pending query
// is reactive) and the backend's "Done…" message appears in the transcript.
export const AssistantProposalCard = ({
	proposal,
}: {
	proposal: MobileProposal;
}) => {
	const confirmProposal = useMutation(api.assistant.confirmProposal);
	const rejectProposal = useMutation(api.assistant.rejectProposal);
	const { openDraftEdit } = useTaskNavigator();
	const { ensureCanWrite, handleWriteError } = usePlanningWriteGate();

	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [reviewed, setReviewed] = useState(false);
	const [editedDrafts, setEditedDrafts] = useState<DraftValue[]>(
		proposal.kind === "createItems" && Array.isArray(proposal.payload?.drafts)
			? (proposal.payload.drafts as DraftValue[])
			: [],
	);

	const needsOwnerNames =
		proposal.kind === "updateItem" ||
		proposal.kind === "assign" ||
		proposal.kind === "bulkItemAction";
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		needsOwnerNames ? { householdId: proposal.householdId } : "skip",
	) as MemberEntry[] | undefined;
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

	const isCreate = proposal.kind === "createItems";
	const { kidById } = useKidTags();
	const diffRows = proposalDiffRows(proposal, resolveOwnerName, (kidId) =>
		kidId ? (kidById.get(kidId)?.name ?? null) : null,
	);
	const anyNeedsReview = editedDrafts.some((draft) => draft.requiresReview);
	const icon = KIND_ICON[proposal.kind];

	const confirm = async (editedPayload?: { drafts: DraftValue[] }) => {
		if (!ensureCanWrite("confirm_assistant_proposal")) return;
		setBusy(true);
		setError(null);
		try {
			const res = (await confirmProposal({
				proposalId: proposal._id,
				...(editedPayload ? { editedPayload } : {}),
			})) as { status: string };
			if (res.status === "applied") {
				trackEvent("ask_proposal_confirmed", { kind: proposal.kind });
				hapticSuccess();
			} else if (res.status === "rejected") {
				// already handled elsewhere
			} else {
				setError(`This change ${res.status}. Ask again to retry.`);
			}
		} catch (error) {
			if (!handleWriteError(error, "confirm_assistant_proposal")) {
				setError("Couldn't apply that — try again.");
			}
		} finally {
			setBusy(false);
		}
	};

	const reject = async () => {
		setBusy(true);
		setError(null);
		try {
			await rejectProposal({ proposalId: proposal._id });
			trackEvent("ask_proposal_rejected", { kind: proposal.kind });
			hapticWarning();
		} catch {
			setError("Couldn't dismiss that — try again.");
		} finally {
			setBusy(false);
		}
	};

	// Open the edit sheet for one draft. When autoConfirm, confirm with the edited
	// set as soon as the user saves (the requiresReview "review & add" path).
	const editDraft = (index: number, autoConfirm: boolean) => {
		const base = editedDrafts;
		openDraftEdit(
			base[index],
			(edited) => {
				const next = base.map((draft, i) => (i === index ? edited : draft));
				setEditedDrafts(next);
				setReviewed(true);
				if (autoConfirm) void confirm({ drafts: next });
			},
			{ source: "inbox" },
		);
	};

	const isSingleCreate = isCreate && editedDrafts.length === 1;
	const mustReviewFirst = isSingleCreate && anyNeedsReview && !reviewed;
	const primaryLabel = isCreate
		? mustReviewFirst
			? "Review & add"
			: editedDrafts.length > 1
				? "Add all"
				: "Add"
		: "Confirm";

	const onPrimary = () => {
		if (mustReviewFirst) {
			editDraft(0, true);
			return;
		}
		if (isCreate) {
			void confirm({ drafts: editedDrafts });
			return;
		}
		void confirm();
	};

	return (
		<View
			className="overflow-hidden rounded-2xl border bg-surface"
			style={{ borderColor: sageBorder }}
		>
			<View
				className="flex-row items-start gap-3 border-b border-oat-light px-4 py-3"
				style={{ backgroundColor: sageHeader }}
			>
				<View
					className="h-8 w-8 items-center justify-center rounded-full"
					style={{ backgroundColor: sageIconBg }}
				>
					<Feather name={icon} size={16} color={solenneColors.sageDark} />
				</View>
				<View className="flex-1">
					<Text className="font-mono-medium text-[10px] tracking-[1.2px] uppercase text-espresso-50">
						{proposalKindLabel(proposal.kind)}
					</Text>
					<Text className="font-body-bold text-[15px] leading-[20px] text-espresso">
						{proposalSummary(proposal)}
					</Text>
				</View>
			</View>

			<View className="gap-3 px-4 py-3">
				{isCreate && anyNeedsReview ? (
					<View className="flex-row items-start gap-2 rounded-lg border border-[#e6c45e] bg-[#fdf6e3] px-3 py-2">
						<Feather name="alert-triangle" size={14} color="#8a6d1f" />
						<Text className="flex-1 font-body text-[12px] leading-[17px] text-[#8a6d1f]">
							Double-check the highlighted details before adding.
						</Text>
					</View>
				) : null}

				{isCreate && editedDrafts.length > 0
					? editedDrafts.map((draft, index) => {
							const dateLabel = getDraftDateLabel(draft);
							const repeatLabel = getDraftRecurrenceLabel(draft);
							const kid = draft.kidId ? kidById.get(draft.kidId) : undefined;
							return (
								<View
									// biome-ignore lint/suspicious/noArrayIndexKey: drafts are a stable parse snapshot
									key={index}
									className="rounded-lg border border-oat-light px-3 py-2"
									style={{ backgroundColor: draftBg }}
								>
									<View className="flex-row items-center justify-between gap-2">
										<Text
											className="flex-1 font-body-medium text-[14px] text-espresso"
											numberOfLines={2}
										>
											{draft.title}
										</Text>
										{kid ? <KidTagChip kid={kid} /> : null}
										{editedDrafts.length > 1 ? (
											<Text
												accessibilityRole="button"
												onPress={() => editDraft(index, false)}
												className="font-body-medium text-[12px] text-sage-dark"
											>
												Edit
											</Text>
										) : null}
									</View>
									{dateLabel || repeatLabel || draft.type ? (
										<Text className="mt-0.5 font-body text-[12px] text-espresso-50">
											{[
												dateLabel,
												repeatLabel,
												draft.type ? capitalize(draft.type) : null,
											]
												.filter(Boolean)
												.join(" · ")}
										</Text>
									) : null}
								</View>
							);
						})
					: null}

				{diffRows.length > 0 ? (
					<View className="gap-2">
						{diffRows.map((row) => (
							<View key={row.key} className="flex-row gap-3">
								<Text className="w-[84px] font-body-medium text-[12px] text-espresso-50">
									{row.label}
								</Text>
								<View className="flex-1 flex-row flex-wrap items-center gap-1.5">
									<Text
										className="font-body text-[13px] text-espresso-50"
										style={{ textDecorationLine: "line-through" }}
									>
										{row.before}
									</Text>
									<Feather
										name="arrow-right"
										size={12}
										color={solenneColors.espresso50}
									/>
									<Text className="font-body-medium text-[13px] text-espresso">
										{row.after}
									</Text>
								</View>
							</View>
						))}
					</View>
				) : null}

				{error ? (
					<Text className="font-body text-[12px] text-[#a14545]">{error}</Text>
				) : null}

				<View className="flex-row items-center gap-2 pt-1">
					<Button
						size="sm"
						isLoading={busy}
						onPress={onPrimary}
						leadingIcon={
							<Feather name="check" size={14} color={solenneColors.surface} />
						}
					>
						{primaryLabel}
					</Button>
					{isSingleCreate ? (
						<Button
							size="sm"
							variant="muted"
							disabled={busy}
							onPress={() => editDraft(0, false)}
						>
							Edit
						</Button>
					) : null}
					<View className="flex-1" />
					<Button
						size="sm"
						variant="dangerGhost"
						disabled={busy}
						onPress={reject}
					>
						Reject
					</Button>
				</View>
			</View>
		</View>
	);
};
