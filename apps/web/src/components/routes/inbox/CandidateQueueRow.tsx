import type { Id } from "@convex/_generated/dataModel";
import { IconButton, TypeBadge } from "@solenne/ui";
import { Calendar, Check, Mail, Paperclip, X } from "lucide-react";
import { KidTagChip } from "@/components/kids/KidTagChip";
import type { CandidateReviewItemData } from "@/components/planning/planningItemDrawerShared";
import { getItemType } from "@/lib/itemTypeConfig";
import { useKidTags } from "@/lib/kidTags";
import { getCandidateDate } from "./inboxDisplay";

type CandidateQueueRowProps = {
	item: CandidateReviewItemData;
	isBusy: boolean;
	onOpenCandidate: (candidate: CandidateReviewItemData) => void;
	onApprove: (candidateId: Id<"extractionCandidates">) => void;
	onDismiss: (candidateId: Id<"extractionCandidates">) => void;
};

export const CandidateQueueRow = ({
	item,
	isBusy,
	onOpenCandidate,
	onApprove,
	onDismiss,
}: CandidateQueueRowProps) => {
	const { kidById } = useKidTags();
	const kid = item.kidId ? kidById.get(item.kidId) : undefined;
	const date = getCandidateDate(item);
	const itemType = getItemType(item.itemType);
	const fromAttachment = item.evidenceSource === "attachment";

	return (
		<div className="group">
			<div className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-hover">
				<TypeBadge className="shrink-0" itemType={itemType} />

				<button
					type="button"
					onClick={() => onOpenCandidate(item)}
					className="min-w-0 flex-1 cursor-pointer border-none bg-transparent p-0 text-left"
				>
					<p className="m-0 truncate text-sm font-medium text-espresso">
						{item.title}
					</p>
					<div className="mt-0.5 flex items-center gap-2">
						{kid ? (
							<KidTagChip
								kid={kid}
								title={`Kid: ${kid.name}. Click to review or change.`}
							/>
						) : null}
						<span className="hidden truncate text-xs text-espresso-50 sm:flex">
							<span className="inline-flex min-w-0 items-center gap-1 truncate">
								<Mail className="h-3 w-3 shrink-0" />
								{item.message?.fromName ?? item.message?.fromAddress ?? "Email"}
							</span>
						</span>
						{date ? (
							<span className="flex shrink-0 items-center gap-1 text-xs text-espresso-50">
								<Calendar className="h-3 w-3" />
								{date}
							</span>
						) : null}
						{fromAttachment ? (
							<span
								className="flex min-w-0 shrink items-center gap-1 text-xs text-espresso-50"
								title={
									item.attachmentFilename
										? `From attachment: ${item.attachmentFilename}`
										: "From attachment"
								}
							>
								<Paperclip className="h-3 w-3 shrink-0" />
								<span className="truncate">
									{item.attachmentFilename ?? "Attachment"}
								</span>
							</span>
						) : null}
					</div>
				</button>

				<div className="flex shrink-0 items-center gap-1.5 opacity-60 transition-opacity group-hover:opacity-100">
					<IconButton
						disabled={isBusy}
						onClick={() => onApprove(item._id)}
						title="Add to calendar"
						className="h-8 w-8"
						size="sm"
						variant="secondary"
					>
						<Check className="h-4 w-4" />
					</IconButton>
					<IconButton
						disabled={isBusy}
						onClick={() => onDismiss(item._id)}
						title="Dismiss"
						className="h-8 w-8 bg-oat-light text-espresso-50 hover:bg-type-deadline/15 hover:text-type-deadline"
						size="sm"
						variant="ghost"
					>
						<X className="h-4 w-4" />
					</IconButton>
				</div>
			</div>
		</div>
	);
};
