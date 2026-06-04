import { api } from "@convex/_generated/api";
import { useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "@tanstack/react-router";
import { usePaginatedQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ArrowUpRight, Forward, Mail } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import {
	EMAIL_LIST_PAGE_SIZE,
	getEmailListFirstPageQuery,
} from "@/lib/emailListPrefetch";
import { LoadingScreen } from "../../LoadingScreen";
import { InboxForwardingHint } from "../inbox/InboxForwardingHint";
import { EmailListRow } from "./EmailListRow";

type EmailListFirstPage = FunctionReturnType<
	typeof api.ingestion.listMessagesByHousehold
>;

export const EmailListPage = () => {
	const queryClient = useQueryClient();
	const household = useQuery(api.households.getCurrentHousehold);

	const pagination = usePaginatedQuery(
		api.ingestion.listMessagesByHousehold,
		household ? { householdId: household._id } : "skip",
		{ initialNumItems: EMAIL_LIST_PAGE_SIZE },
	);

	if (household === undefined) {
		return <LoadingScreen />;
	}

	if (household === null) {
		return (
			<Navigate
				to="/onboarding"
				search={{
					step: undefined,
					tab: undefined,
					invite: undefined,
					inviteStatus: undefined,
				}}
				replace
			/>
		);
	}

	const { results, status, loadMore } = pagination;
	const isLoadingInitial = status === "LoadingFirstPage";
	const preloadedFirstPage = household
		? queryClient.getQueryData<EmailListFirstPage>(
				getEmailListFirstPageQuery(household._id).queryKey,
			)
		: undefined;
	const visibleResults =
		isLoadingInitial && preloadedFirstPage ? preloadedFirstPage.page : results;
	const isLoadingList = isLoadingInitial && !preloadedFirstPage;
	const isEmpty = !isLoadingList && visibleResults.length === 0;

	return (
		<div className="mx-auto w-full max-w-4xl space-y-4 pb-24 lg:pb-0">
			<header className="flex items-center gap-2">
				<Mail className="h-5 w-5 text-espresso-75" />
				<h1 className="m-0 font-display text-lg font-medium text-espresso">
					Ingested emails
				</h1>
			</header>

			{isLoadingList ? (
				<div className="rounded-xl border border-oat bg-surface px-5 py-8 text-center text-sm text-espresso-50">
					Loading…
				</div>
			) : isEmpty ? (
				<div className="rounded-xl border border-oat bg-surface px-6 py-10">
					<div className="mx-auto flex max-w-md flex-col items-center text-center">
						<div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-oat-light">
							<Forward className="h-5 w-5 text-espresso-75" />
						</div>
						<p className="m-0 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-espresso-50">
							No emails yet
						</p>
						<h2 className="m-0 mt-2 font-display text-lg font-medium text-espresso">
							Forward your first email
						</h2>
						<p className="mb-5 mt-2 text-sm text-espresso-50">
							Send any email to your Solenne address and we'll pull out anything
							worth tracking.
						</p>
						<div className="w-full">
							<InboxForwardingHint householdId={household._id} />
						</div>
						<Link
							to="/onboarding"
							search={{
								step: "forwarding-filter",
								tab: undefined,
								invite: undefined,
								inviteStatus: undefined,
							}}
							onClick={() =>
								trackEvent("gmail_setup_opened", { source: "emails_empty" })
							}
							className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-espresso-75 underline-offset-4 transition-colors hover:text-espresso hover:underline"
						>
							Or set up automated forwarding
							<ArrowUpRight className="h-3.5 w-3.5" />
						</Link>
					</div>
				</div>
			) : (
				<div className="overflow-hidden divide-y divide-oat rounded-xl border border-oat bg-surface">
					{visibleResults.map((message) => (
						<EmailListRow key={message._id} message={message} />
					))}
				</div>
			)}

			{status === "CanLoadMore" ? (
				<div className="flex justify-center">
					<button
						type="button"
						onClick={() => loadMore(EMAIL_LIST_PAGE_SIZE)}
						className="rounded-lg border border-oat bg-surface px-4 py-2 text-sm font-medium text-espresso-75 transition-colors hover:bg-oat-light hover:text-espresso"
					>
						Load more
					</button>
				</div>
			) : status === "LoadingMore" ? (
				<div className="text-center text-sm text-espresso-50">Loading…</div>
			) : null}
		</div>
	);
};
