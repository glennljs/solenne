import { api } from "@convex/_generated/api";
import { useQuery } from "convex/react";
import { GmailConnectionRow } from "./GmailConnectionRow";
import { ForwardingEmailRow } from "./ForwardingEmailRow";

export const ConnectedAccountsSection = () => {
	const household = useQuery(api.households.getCurrentHousehold);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
	const forwardingInboxState = household === null ? null : forwardingInbox;
	const gmailConnection = useQuery(
		api.gmail.getCurrentHouseholdConnection,
		household ? { householdId: household._id } : "skip",
	);
	const connection =
		household === null ? { status: "disconnected" as const } : gmailConnection;

	return (
		<section>
			<div className="mb-2 pl-1 font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--solenne-text-muted)]">
				Connected Accounts
			</div>
			<div className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-card shadow-[var(--solenne-card-shadow)]">
				<ForwardingEmailRow forwardingInbox={forwardingInboxState} />
				<GmailConnectionRow
					connection={connection}
					householdId={household?._id ?? null}
				/>
				<div className="px-4 py-3 text-xs text-[var(--solenne-text-muted)] md:px-[18px]">
					More connectors will land here once Gmail is stable for every
					household.
				</div>
			</div>
		</section>
	);
};
