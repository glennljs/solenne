import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@solenne/ui";
import { Check, Copy, Forward, Plus } from "lucide-react";
import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";

type InboxForwardingHintProps = {
	householdId: Id<"households">;
	onCreateItem?: () => void;
};

export const InboxForwardingHint = ({
	householdId,
	onCreateItem,
}: InboxForwardingHintProps) => {
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		{ householdId },
	);
	const [copied, setCopied] = useState(false);

	const forwardingAddress =
		forwardingInbox && "forwardingAddress" in forwardingInbox
			? forwardingInbox.forwardingAddress
			: null;

	if (!forwardingAddress) return null;

	const handleCopy = () => {
		navigator.clipboard
			.writeText(forwardingAddress)
			.then(() => {
				trackEvent("forwarding_address_copied", {
					kind: "address",
					source: "inbox",
				});
				setCopied(true);
				window.setTimeout(() => setCopied(false), 2000);
			})
			.catch(() => {});
	};

	return (
		<div className="flex w-full items-stretch gap-2">
			<button
				type="button"
				onClick={handleCopy}
				aria-label={`Copy forwarding address ${forwardingAddress}`}
				data-tour-id="tour-forwarding"
				className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg border border-oat bg-surface px-3 py-2 text-left transition-colors hover:border-oat-dark hover:bg-oat-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage/40"
			>
				<Forward className="h-3.5 w-3.5 shrink-0 text-espresso-50" />
				<span className="hidden shrink-0 text-xs text-espresso-50 sm:inline">
					Forward emails to
				</span>
				<code className="min-w-0 flex-1 truncate font-mono text-xs text-espresso">
					{forwardingAddress}
				</code>
				<span
					className={`flex shrink-0 items-center gap-1 text-xs font-medium transition-colors ${
						copied
							? "text-sage-dark"
							: "text-espresso-50 group-hover:text-espresso"
					}`}
				>
					{copied ? (
						<Check className="h-3.5 w-3.5" />
					) : (
						<Copy className="h-3.5 w-3.5" />
					)}
					{copied ? "Copied" : "Copy"}
				</span>
			</button>

			{onCreateItem ? (
				<Button onClick={onCreateItem} size="sm" className="shrink-0 gap-1.5">
					<Plus className="h-3.5 w-3.5 shrink-0" />
					<span className="hidden sm:inline">Create manually</span>
					<span className="sm:hidden">Create</span>
				</Button>
			) : null}
		</div>
	);
};
