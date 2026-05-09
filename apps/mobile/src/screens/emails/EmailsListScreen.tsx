import { useQuery, usePaginatedQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

import { api } from "@/convex/api";
import { Button } from "@/design/primitives";
import { typography } from "@/design/typography";

import { EmailCard, type EmailCardMessage } from "./EmailCard";

const EMAIL_LIST_PAGE_SIZE = 10;

type EmailListItem = FunctionReturnType<
	typeof api.ingestion.listMessagesByHousehold
>["page"][number];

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
			minute: "2-digit"
		});
	}

	const isSameYear = date.getFullYear() === now.getFullYear();
	return date.toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: isSameYear ? undefined : "numeric"
	});
};

const toEmailCardMessage = (message: EmailListItem): EmailCardMessage => ({
	_id: message._id,
	status: message.status,
	subject: message.subject,
	snippet: message.snippet,
	dateLabel: formatReceivedAt(message.receivedAt),
	extractionRun: message.extractionRun,
	isExtractionProcessing: message.isExtractionProcessing,
	pendingCount: message.candidateCounts.pendingReview,
	promotedCount: message.candidateCounts.promoted,
	dismissedCount: message.candidateCounts.dismissed,
	hasAttachments: message.hasAttachments,
	attachmentCount: message.attachmentCount
});

export const EmailsListScreen = () => {
	const router = useRouter();
	const household = useQuery(api.households.getCurrentHousehold);
	const pagination = usePaginatedQuery(
		api.ingestion.listMessagesByHousehold,
		household ? { householdId: household._id } : "skip",
		{ initialNumItems: EMAIL_LIST_PAGE_SIZE }
	);

	const { results, status, loadMore } = pagination;
	const isLoadingInitial = status === "LoadingFirstPage";
	const isEmpty = !isLoadingInitial && results.length === 0;
	const messages = results.map(toEmailCardMessage);

	return (
		<View className="gap-4">
			<View className="gap-1">
				<Text style={typography.eyebrow}>
					Ingested emails
				</Text>
				<Text style={typography.title}>
					Emails
				</Text>
			</View>

			<View className="gap-3">
				{household === undefined || isLoadingInitial ? (
					<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
						Loading emails...
					</Text>
				) : household === null ? (
					<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
						Create or join a household to review ingested emails.
					</Text>
				) : isEmpty ? (
					<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
						No emails have been ingested yet.
					</Text>
				) : (
					messages.map((message) => (
						<EmailCard
							key={message._id}
							message={message}
							onPress={() =>
								router.push({
									pathname: "/emails/[messageId]",
									params: { messageId: message._id, from: "emails" }
								})
							}
						/>
					))
				)}
			</View>

			{household && status === "CanLoadMore" ? (
				<Button
					variant="outline"
					onPress={() => loadMore(EMAIL_LIST_PAGE_SIZE)}
				>
					Load more
				</Button>
			) : household && status === "LoadingMore" ? (
				<Text className="text-espresso-50 font-body text-center text-[14px] leading-[20px]">
					Loading...
				</Text>
			) : null}
		</View>
	);
};
