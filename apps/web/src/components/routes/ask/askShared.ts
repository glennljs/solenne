import type { Id } from "@convex/_generated/dataModel";
import type { AssistantProposal as SharedAssistantProposal } from "@solenne/planning";

export type {
	AskChipIntent,
	AskChipTone,
	AskSuggestedChip,
	OwnerNameResolver,
	ProposalDiffRow,
	ProposalKind,
} from "@solenne/planning";
// Proposal/chip helpers now live in `@solenne/planning` so web and mobile share
// one implementation. Re-exported here to keep existing web import sites stable.
export {
	ASK_WORKING_STATEMENTS,
	buildCreateItemsEditedPayload,
	CAPABILITY_SECTIONS,
	DEFAULT_ASK_CHIPS,
	proposalAppliedAcknowledgement,
	proposalDiffRows,
	proposalKindLabel,
	proposalSummary,
} from "@solenne/planning";

// Pending proposal as returned by assistant.listPendingProposals, specialized
// with this app's branded Convex Id types.
export type AssistantProposal = SharedAssistantProposal<
	Id<"assistantProposals">,
	Id<"households">,
	Id<"items">
>;
