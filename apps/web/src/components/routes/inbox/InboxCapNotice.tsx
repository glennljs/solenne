import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Link } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";

type InboxCapNoticeProps = {
	householdId: Id<"households">;
};

export const InboxCapNotice = ({ householdId }: InboxCapNoticeProps) => {
	const notice = useQuery(api.email_usage.getHouseholdCappedEmailNotice, {
		householdId,
	});

	if (!notice || notice.cappedCount === 0) return null;

	const isSingle = notice.cappedCount === 1;
	const capLabel = notice.cap === "unlimited" ? "" : ` (${notice.cap}/month)`;

	return (
		<div className="flex w-full items-start gap-2.5 rounded-lg border border-solenne-amber/40 bg-solenne-amber/10 px-3 py-2.5 text-xs leading-relaxed text-espresso-75">
			<TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-solenne-amber" />
			<p className="m-0 min-w-0 flex-1">
				<span className="font-medium text-espresso">
					You've reached this month's email limit{capLabel}.
				</span>{" "}
				{notice.cappedCount} forwarded {isSingle ? "email" : "emails"}{" "}
				{isSingle ? "wasn't" : "weren't"} processed, so no items were created from{" "}
				{isSingle ? "it" : "them"}. Processing resumes next month, or{" "}
				<Link
					to="/settings"
					search={{ tab: "billing" }}
					className="font-medium text-sage-dark underline"
				>
					manage your plan
				</Link>
				.
			</p>
		</div>
	);
};
