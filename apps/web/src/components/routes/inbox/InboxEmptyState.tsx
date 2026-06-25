import { Inbox } from "lucide-react";
import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";

type InboxEmptyStateProps = {
	hasReceivedEmail: boolean;
};

export const InboxEmptyState = ({ hasReceivedEmail }: InboxEmptyStateProps) => {
	useEffect(() => {
		trackEvent("inbox_empty_state_viewed", { hasReceivedEmail });
	}, [hasReceivedEmail]);

	return (
		<div className="rounded-2xl border border-dashed border-stone/60 bg-surface px-6 py-10 text-center">
			<div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-sage/12 text-sage-dark">
				<Inbox className="h-5 w-5" />
			</div>
			<h2 className="mx-auto mt-4 max-w-md text-balance font-display text-base font-semibold text-espresso">
				{hasReceivedEmail ? "You're all caught up" : "Forward your first email"}
			</h2>
			<p className="mx-auto mt-1.5 max-w-md text-sm text-espresso-50">
				{hasReceivedEmail
					? "Nothing to review right now. New suggestions will show up here as you forward emails."
					: "Send a permission slip, fee notice, or event invite above — Solenne pulls out the dates, deadlines, and to-dos for you."}
			</p>
			{hasReceivedEmail ? null : (
				<p className="mx-auto mt-2 max-w-md text-xs text-espresso-50">
					No email yet? Ask <span className="font-semibold">Sol</span> or hit{" "}
					<span className="font-semibold">Create manually</span> to add one
					yourself.
				</p>
			)}
		</div>
	);
};
