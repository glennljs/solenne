import type { api } from "@convex/_generated/api";
import { Link } from "@tanstack/react-router";
import type { FunctionReturnType } from "convex/server";
import { Loader2, Lock, Paperclip } from "lucide-react";

type PageItem = FunctionReturnType<
	typeof api.ingestion.listMessagesByHousehold
>["page"][number];

type EmailListRowProps = {
	message: PageItem;
};

const formatReceivedAt = (timestamp: number) => {
	const date = new Date(timestamp);
	const now = new Date();
	const isSameDay =
		date.getFullYear() === now.getFullYear() &&
		date.getMonth() === now.getMonth() &&
		date.getDate() === now.getDate();
	if (isSameDay) {
		return date.toLocaleTimeString("en-US", {
			hour: "numeric",
			minute: "2-digit",
		});
	}
	const isSameYear = date.getFullYear() === now.getFullYear();
	return date.toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: isSameYear ? undefined : "numeric",
	});
};

type ChipTone =
	| "pending"
	| "added"
	| "dismissed"
	| "processing"
	| "withheld"
	| "failed"
	| "empty";

const CHIP_CLASSES: Record<ChipTone, string> = {
	pending: "bg-solenne-amber/15 text-solenne-amber",
	added: "bg-sage-light text-sage-dark",
	dismissed: "bg-oat-light text-espresso-50",
	processing: "bg-solenne-amber/15 text-solenne-amber",
	withheld: "bg-oat-light text-espresso-75",
	failed: "bg-type-deadline/10 text-type-deadline",
	empty: "bg-oat-light text-espresso-50",
};

export const EmailListRow = ({ message }: EmailListRowProps) => {
	const { pendingReview, promoted, dismissed } = message.candidateCounts;
	const subjectDisplay = message.subject?.trim()
		? message.subject
		: "(no subject)";
	const hasCandidates = pendingReview + promoted + dismissed > 0;
	const runFailed =
		message.extractionRun?.status === "failed" || message.status === "error";
	const runCompletedEmpty =
		!hasCandidates &&
		(message.extractionRun?.status === "completed" ||
			message.status === "processed" ||
			message.status === "needsReview");

	// Pick a single most-informative status chip, mirroring the mobile
	// EmailCard, instead of stacking one chip per count. The reprocess action
	// itself lives on the detail page — rows only hint at it.
	const primaryChip =
		message.status === "withheld"
			? { tone: "withheld" as const, label: "Held — subscribe to process" }
			: message.isExtractionProcessing
				? { tone: "processing" as const, label: "Processing" }
				: pendingReview > 0
					? { tone: "pending" as const, label: `${pendingReview} pending` }
					: promoted > 0
						? { tone: "added" as const, label: `${promoted} added` }
						: dismissed > 0
							? {
									tone: "dismissed" as const,
									label: `${dismissed} dismissed`,
								}
							: runFailed
								? {
										tone: "failed" as const,
										label: "Failed — open to reprocess",
									}
								: runCompletedEmpty
									? {
											tone: "empty" as const,
											label: "No items found — open to reprocess",
										}
									: null;

	// Leading dot for at-a-glance status, matching the mobile card.
	const dotClass =
		message.status === "withheld"
			? "bg-espresso-50"
			: message.isExtractionProcessing || pendingReview > 0
				? "bg-solenne-amber"
				: promoted > 0
					? "bg-sage-dark"
					: null;

	return (
		<Link
			to="/emails/$messageId"
			params={{ messageId: message._id }}
			search={{ from: "emails" }}
			preload="intent"
			className="flex items-center gap-3 px-5 py-4 no-underline transition-colors hover:bg-oat-light/60"
		>
			<span className="flex w-2 shrink-0 justify-center">
				{dotClass ? (
					<span
						className={`h-[7px] w-[7px] rounded-full ${dotClass}`}
						aria-hidden
					/>
				) : null}
			</span>
			<div className="min-w-0 flex-1">
				<div className="flex items-baseline justify-between gap-3">
					<span className="truncate font-display text-sm font-medium text-espresso">
						{subjectDisplay}
					</span>
					<span className="shrink-0 text-xs text-espresso-50">
						{formatReceivedAt(message.receivedAt)}
					</span>
				</div>
				<div className="mt-1 flex items-center gap-2">
					<p className="m-0 min-w-0 flex-1 truncate text-xs text-espresso-50">
						{message.snippet ?? ""}
					</p>
					{message.hasAttachments ? (
						<span className="inline-flex shrink-0 items-center gap-1 text-xs text-espresso-50">
							<Paperclip className="h-3 w-3" aria-hidden />
							{message.attachmentCount}
						</span>
					) : null}
					{primaryChip ? (
						<span
							className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${CHIP_CLASSES[primaryChip.tone]}`}
						>
							{primaryChip.tone === "withheld" ? (
								<Lock className="h-3 w-3" aria-hidden />
							) : null}
							{primaryChip.tone === "processing" ? (
								<Loader2 className="h-3 w-3 animate-spin" aria-hidden />
							) : null}
							{primaryChip.label}
						</span>
					) : null}
				</div>
			</div>
		</Link>
	);
};
