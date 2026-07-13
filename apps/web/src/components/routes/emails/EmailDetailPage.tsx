import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { BillingWritePromptDialog } from "@/components/billing/BillingWritePromptDialog";
import { usePlanningWriteGate } from "@/components/billing/usePlanningWriteGate";
import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { KidTagsProvider } from "@/lib/kidTags";
import { log } from "@/lib/logger";
import { LoadingScreen } from "../../LoadingScreen";
import { EmailBodyViewer } from "./EmailBodyViewer";
import { EmailCandidatesList } from "./EmailCandidatesList";
import { EmailDetailHeader } from "./EmailDetailHeader";
import { EmailReprocessSheet } from "./EmailReprocessSheet";
import { useEmailReprocess } from "./useEmailReprocess";

type EmailDetailPageProps = {
	messageId: Id<"messages">;
	highlight?: string;
	from?: "inbox" | "emails";
};

type EmailDetailDrawerState =
	| { type: "closed" }
	| { type: "candidate"; candidate: CandidateReviewItemData }
	| { type: "item"; itemId: Id<"items"> };

export const EmailDetailPage = ({
	messageId,
	highlight,
	from,
}: EmailDetailPageProps) => {
	const message = useQuery(api.ingestion.getMessageForReview, { messageId });
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const writeGate = usePlanningWriteGate(message?.householdId);
	const [drawerState, setDrawerState] = useState<EmailDetailDrawerState>({
		type: "closed",
	});
	const [inflightCandidateId, setInflightCandidateId] =
		useState<Id<"extractionCandidates"> | null>(null);
	const reprocess = useEmailReprocess({
		messageId,
		status: message?.status,
		isExtractionProcessing: message?.isExtractionProcessing ?? false,
	});

	if (message === undefined) {
		return <LoadingScreen />;
	}

	if (message === null) {
		return (
			<div className="mx-auto w-full max-w-4xl">
				<p className="text-sm text-espresso-50">Email not found.</p>
			</div>
		);
	}

	const handleApprove = async (candidateId: Id<"extractionCandidates">) => {
		if (inflightCandidateId) return;
		if (!writeGate.ensureCanWrite("approve_candidate")) return;
		setInflightCandidateId(candidateId);
		try {
			await approveCandidate({ candidateId });
			const candidate = message.candidates.find((c) => c._id === candidateId);
			if (candidate) {
				trackEvent("inbox_candidate_approved", {
					itemType: candidate.itemType,
				});
			}
		} catch (error) {
			writeGate.handleWriteError(error, "approve_candidate");
			log.error("Approve candidate failed", {
				candidateId,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setInflightCandidateId(null);
		}
	};

	const handleDismiss = async (candidateId: Id<"extractionCandidates">) => {
		if (inflightCandidateId) return;
		if (!writeGate.ensureCanWrite("dismiss_candidate")) return;
		setInflightCandidateId(candidateId);
		try {
			await dismissCandidate({ candidateId });
			const candidate = message.candidates.find((c) => c._id === candidateId);
			if (candidate) {
				trackEvent("inbox_candidate_dismissed", {
					itemType: candidate.itemType,
				});
			}
		} catch (error) {
			writeGate.handleWriteError(error, "dismiss_candidate");
			log.error("Dismiss candidate failed", {
				candidateId,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setInflightCandidateId(null);
		}
	};

	return (
		// Kid tags feed the candidate chips and the review drawer's kid picker.
		<KidTagsProvider householdId={message.householdId}>
			<div className="mx-auto w-full max-w-4xl space-y-6 pb-24 lg:pb-0">
				<EmailDetailHeader
					subject={message.subject}
					fromName={message.fromName}
					fromAddress={message.fromAddress}
					toAddresses={message.toAddresses}
					receivedAt={message.receivedAt}
					attachmentCount={message.attachmentCount}
					attachmentDescriptors={message.attachmentDescriptors}
					contentTruncated={message.contentTruncated}
					from={from}
				/>

				<EmailBodyViewer
					normalizedHtml={message.normalizedHtml}
					normalizedText={message.normalizedText}
					highlight={highlight}
				/>

				<EmailCandidatesList
					candidates={message.candidates}
					extractionRun={message.extractionRun}
					isExtractionProcessing={message.isExtractionProcessing}
					isWithheld={message.status === "withheld"}
					reprocess={reprocess.controls}
					inflightCandidateId={inflightCandidateId}
					onReviewCandidate={(candidate) =>
						setDrawerState({ type: "candidate", candidate })
					}
					onOpenPromotedItem={(itemId) =>
						setDrawerState({ type: "item", itemId })
					}
					onApproveCandidate={(id) => void handleApprove(id)}
					onDismissCandidate={(id) => void handleDismiss(id)}
				/>

				<EmailReprocessSheet
					open={reprocess.sheetOpen}
					guidance={reprocess.guidance}
					submitting={reprocess.submitting}
					onOpenChange={reprocess.setSheetOpen}
					onGuidanceChange={reprocess.setGuidance}
					onSubmit={() => void reprocess.submit()}
				/>

				{drawerState.type === "candidate" ? (
					<PlanningItemDrawer
						source="inbox"
						mode="candidate"
						candidate={drawerState.candidate}
						open
						onViewFullEmail={() => setDrawerState({ type: "closed" })}
						onOpenChange={(open) => {
							if (!open) setDrawerState({ type: "closed" });
						}}
					/>
				) : drawerState.type === "item" ? (
					<PlanningItemDrawer
						source="inbox"
						mode="item"
						itemId={drawerState.itemId}
						open
						onOpenChange={(open) => {
							if (!open) setDrawerState({ type: "closed" });
						}}
					/>
				) : null}
				<BillingWritePromptDialog
					prompt={writeGate.prompt}
					onClose={writeGate.closePrompt}
					onCta={writeGate.openBilling}
				/>
			</div>
		</KidTagsProvider>
	);
};
