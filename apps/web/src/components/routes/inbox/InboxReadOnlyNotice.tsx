import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { TRIAL_LENGTH_DAYS } from "@/lib/billingPlan";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";

type InboxReadOnlyNoticeProps = {
	householdId: Id<"households">;
};

// Persistent read-only signal for households that skipped the onboarding paywall.
// Keeps the trial offer in front of the user and links to the billing settings
// tab, where the full checkout lives. Only shown when billing is enforced and the
// household isn't entitled.
export const InboxReadOnlyNotice = ({
	householdId,
}: InboxReadOnlyNoticeProps) => {
	const access = useQuery(api.billing.getAccess, { householdId });

	if (!access?.enforced || access.entitlementActive) return null;

	// "none" means the household never trialed; any other inactive status
	// (expired/canceled) means the trial was already used, so we offer
	// resubscription instead of a free trial that doesn't exist — matching the
	// billing settings page, which this banner links to.
	const neverTrialed = access.status === "none";

	return (
		<div className="flex w-full items-start gap-2.5 rounded-lg border border-oat bg-oat-light px-3 py-2.5 text-xs leading-relaxed text-espresso-75">
			<Lock className="mt-0.5 h-4 w-4 shrink-0 text-espresso-50" />
			<p className="m-0 min-w-0 flex-1">
				<span className="font-medium text-espresso">
					You're in read-only mode.
				</span>{" "}
				{neverTrialed
					? `Start your ${TRIAL_LENGTH_DAYS}-day free trial to let Solenne turn forwarded emails into reminders, events, and tasks.`
					: "Resubscribe to let Solenne turn forwarded emails into reminders, events, and tasks."}{" "}
				<Link
					to="/settings"
					search={{ tab: "billing" }}
					onClick={() =>
						trackEvent("read_only_banner_cta_clicked", { surface: "web" })
					}
					className="font-medium text-sage-dark underline"
				>
					{neverTrialed ? "Start free trial" : "Resubscribe"}
				</Link>
				.
			</p>
		</div>
	);
};
