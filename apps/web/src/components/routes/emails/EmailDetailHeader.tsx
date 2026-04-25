import { Link } from "@tanstack/react-router";
import { ArrowLeft, Paperclip } from "lucide-react";

type AttachmentSummary = {
	filename?: string;
	contentType?: string;
};

type EmailDetailHeaderProps = {
	subject?: string;
	fromName?: string;
	fromAddress?: string;
	toAddresses?: string[];
	receivedAt: number;
	attachmentCount: number;
	attachmentDescriptors?: AttachmentSummary[];
	contentTruncated: boolean;
	from?: "inbox" | "emails";
};

const formatFullDate = (timestamp: number) =>
	new Date(timestamp).toLocaleString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});

export const EmailDetailHeader = ({
	subject,
	fromName,
	fromAddress,
	toAddresses,
	receivedAt,
	attachmentCount,
	attachmentDescriptors,
	contentTruncated,
	from,
}: EmailDetailHeaderProps) => {
	const backTo = from === "inbox" ? "/inbox" : "/emails";
	const backLabel = from === "inbox" ? "Back to inbox" : "Back to emails";

	return (
		<div className="space-y-4">
			<Link
				to={backTo}
				preload="intent"
				className="inline-flex items-center gap-1.5 text-sm text-espresso-50 no-underline transition-colors hover:text-espresso"
			>
				<ArrowLeft className="h-4 w-4" />
				{backLabel}
			</Link>

			<div>
				<h1 className="m-0 font-display text-xl font-medium text-espresso">
					{subject?.trim() ? subject : "(no subject)"}
				</h1>
				<div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-espresso-75">
					{fromName ? (
						<span className="font-medium text-espresso">{fromName}</span>
					) : null}
					{fromAddress ? (
						<span className="font-mono text-xs text-espresso-50">
							{fromAddress}
						</span>
					) : null}
					<span className="text-xs text-espresso-50">
						· {formatFullDate(receivedAt)}
					</span>
				</div>
				{toAddresses && toAddresses.length > 0 ? (
					<p className="m-0 mt-1 text-xs text-espresso-50">
						to {toAddresses.join(", ")}
					</p>
				) : null}
			</div>

			{attachmentCount > 0 && attachmentDescriptors ? (
				<div className="flex flex-wrap items-center gap-2 rounded-lg border border-oat bg-oat-light/40 px-3 py-2">
					<Paperclip className="h-3.5 w-3.5 text-espresso-50" />
					<span className="text-xs font-medium text-espresso-75">
						{attachmentCount} attachment
						{attachmentCount === 1 ? "" : "s"}
					</span>
					<span className="text-xs text-espresso-50">
						{attachmentDescriptors
							.map((a) => a.filename ?? a.contentType ?? "attachment")
							.join(", ")}
					</span>
				</div>
			) : null}

			{contentTruncated ? (
				<div className="rounded-lg border border-solenne-amber/40 bg-solenne-amber/10 px-3 py-2 text-xs text-espresso-75">
					This email was truncated during ingestion — the body shown below may
					be incomplete.
				</div>
			) : null}
		</div>
	);
};
