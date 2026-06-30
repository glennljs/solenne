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

export const EmailListRow = ({ message }: EmailListRowProps) => {
	const { pendingReview, promoted, dismissed } = message.candidateCounts;
	const subjectDisplay = message.subject?.trim()
		? message.subject
		: "(no subject)";

	return (
		<Link
			to="/emails/$messageId"
			params={{ messageId: message._id }}
			search={{ from: "emails" }}
			preload="intent"
			className="flex flex-col gap-1 px-5 py-4 no-underline transition-colors hover:bg-oat-light/60"
		>
			<div className="flex items-baseline justify-between gap-3">
				<span className="truncate font-display text-sm font-medium text-espresso">
					{subjectDisplay}
				</span>
				<span className="shrink-0 text-xs text-espresso-50">
					{formatReceivedAt(message.receivedAt)}
				</span>
			</div>
			{message.snippet ? (
				<p className="m-0 line-clamp-1 text-xs text-espresso-50">
					{message.snippet}
				</p>
			) : null}
			<div className="flex flex-wrap items-center gap-2 pt-1">
				{message.status === "withheld" ? (
					<span className="inline-flex items-center gap-1 rounded-full bg-oat-light px-2 py-0.5 text-xs font-medium text-espresso-75">
						<Lock className="h-3 w-3" aria-hidden />
						Held — subscribe to process
					</span>
				) : null}
				{message.isExtractionProcessing ? (
					<span className="inline-flex items-center gap-1 rounded-full bg-solenne-amber/15 px-2 py-0.5 text-xs font-medium text-solenne-amber">
						<Loader2 className="h-3 w-3 animate-spin" aria-hidden />
						Processing
					</span>
				) : null}
				{pendingReview > 0 ? (
					<span className="rounded-full bg-solenne-amber/15 px-2 py-0.5 text-xs font-medium text-solenne-amber">
						{pendingReview} pending
					</span>
				) : null}
				{promoted > 0 ? (
					<span className="rounded-full bg-sage-light px-2 py-0.5 text-xs font-medium text-sage-dark">
						{promoted} added
					</span>
				) : null}
				{dismissed > 0 ? (
					<span className="rounded-full bg-oat-light px-2 py-0.5 text-xs font-medium text-espresso-50">
						{dismissed} dismissed
					</span>
				) : null}
				{message.hasAttachments ? (
					<span className="inline-flex items-center gap-1 text-xs text-espresso-50">
						<Paperclip className="h-3 w-3" />
						{message.attachmentCount}
					</span>
				) : null}
			</div>
		</Link>
	);
};
