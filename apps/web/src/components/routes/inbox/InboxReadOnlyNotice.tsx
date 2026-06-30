import { api } from "@convex/_generated/api";
import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { TRIAL_LENGTH_DAYS } from "@/lib/billingPlan";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";

// Persistent read-only signal for households that skipped the onboarding paywall
// or whose subscription lapsed. Rendered once in the app shell so it appears on
// every authenticated tab (not just the inbox). Keeps the trial/resubscribe
// offer in front of the user, surfaces how many forwarded emails are stored and
// waiting, and links to the billing settings tab where the full checkout lives.
// Only shown when billing is enforced and the household isn't entitled.
export const InboxReadOnlyNotice = () => {
	const household = useQuery(api.households.getCurrentHousehold);
	const householdId = household?._id;
	const access = useQuery(
		api.billing.getAccess,
		householdId ? { householdId } : "skip",
	);
	const withheldCount = useQuery(
		api.ingestion.getWithheldEmailCount,
		householdId ? { householdId } : "skip",
	);

	if (!access?.enforced || access.entitlementActive) return null;

	// "none" means the household never trialed; any other inactive status
	// (expired/canceled) means the trial was already used, so we offer
	// resubscription instead of a free trial that doesn't exist — matching the
	// billing settings page, which this banner links to.
	const neverTrialed = access.status === "none";
	const ctaLabel = neverTrialed ? "Start free trial" : "Resubscribe";
	const action = neverTrialed
		? `Start your ${TRIAL_LENGTH_DAYS}-day free trial`
		: "Resubscribe";

	// Lead with the waiting count when there are stored emails — it's the
	// strongest conversion hook. Fall back to the generic framing otherwise.
	const hasWaiting = (withheldCount ?? 0) > 0;
	const countLabel =
		(withheldCount ?? 0) > 99 ? "99+" : String(withheldCount ?? 0);

	return (
		<div className="mb-3 flex w-full items-start gap-2.5 rounded-lg border border-oat bg-oat-light px-3 py-2.5 text-xs leading-relaxed text-espresso-75">
			<Lock className="mt-0.5 h-4 w-4 shrink-0 text-espresso-50" />
			<p className="m-0 min-w-0 flex-1">
				{hasWaiting ? (
					<>
						<span className="font-medium text-espresso">
							{countLabel} {withheldCount === 1 ? "email is" : "emails are"}{" "}
							waiting to be processed.
						</span>{" "}
						{action} to turn forwarded emails into reminders, events, and tasks.{" "}
					</>
				) : (
					<>
						<span className="font-medium text-espresso">
							You're in read-only mode.
						</span>{" "}
						{action} to let Solenne turn forwarded emails into reminders,
						events, and tasks.{" "}
					</>
				)}
				<Link
					to="/settings"
					search={{ tab: "billing" }}
					onClick={() =>
						trackEvent("read_only_banner_cta_clicked", { surface: "web" })
					}
					className="font-medium text-sage-dark underline"
				>
					{ctaLabel}
				</Link>
				.
			</p>
		</div>
	);
};
