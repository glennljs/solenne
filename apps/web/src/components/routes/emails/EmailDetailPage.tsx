import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { PlanningItemDrawer } from "@/components/planning/PlanningItemDrawer";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { log } from "@/lib/logger";
import { LoadingScreen } from "../../LoadingScreen";
import { EmailBodyViewer } from "./EmailBodyViewer";
import { EmailCandidatesList } from "./EmailCandidatesList";
import { EmailDetailHeader } from "./EmailDetailHeader";

type EmailDetailPageProps = {
	messageId: Id<"messages">;
	highlight?: string;
	from?: "inbox" | "emails";
};

export const EmailDetailPage = ({
	messageId,
	highlight,
	from,
}: EmailDetailPageProps) => {
	const message = useQuery(api.ingestion.getMessageForReview, { messageId });
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const [reviewCandidate, setReviewCandidate] =
		useState<CandidateReviewItemData | null>(null);
	const [inflightCandidateId, setInflightCandidateId] =
		useState<Id<"extractionCandidates"> | null>(null);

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
			log.error("Dismiss candidate failed", {
				candidateId,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setInflightCandidateId(null);
		}
	};

	return (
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
				messageId={message._id}
				candidates={message.candidates}
				extractionRun={message.extractionRun}
				missedExtractionFeedbackSubmitted={
					message.missedExtractionFeedbackSubmitted
				}
				inflightCandidateId={inflightCandidateId}
				onReviewCandidate={setReviewCandidate}
				onApproveCandidate={(id) => void handleApprove(id)}
				onDismissCandidate={(id) => void handleDismiss(id)}
			/>

			{reviewCandidate ? (
				<PlanningItemDrawer
					source="inbox"
					mode="candidate"
					candidate={reviewCandidate}
					open
					onOpenChange={(open) => {
						if (!open) setReviewCandidate(null);
					}}
				/>
			) : null}
		</div>
	);
};
