import { Feather } from "@expo/vector-icons";
import { usePaginatedQuery, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useRouter } from "expo-router";
import { Fragment } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { Button, Card, Separator } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import { typography } from "@/design/typography";
import { trackEvent } from "@/lib/analytics";
import { ForwardingHint } from "@/screens/inbox/ForwardingHint";
import { ReadOnlyBanner } from "@/screens/inbox/ReadOnlyBanner";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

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
	attachmentCount: message.attachmentCount,
});

export const EmailsListScreen = () => {
	const router = useRouter();
	const household = useQuery(api.households.getCurrentHousehold);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
	const access = useQuery(
		api.billing.getAccess,
		household ? { householdId: household._id } : "skip",
	);
	const showReadOnlyBanner =
		Boolean(access?.enforced) && access?.entitlementActive === false;
	const withheldCount = useQuery(
		api.ingestion.getWithheldEmailCount,
		household && showReadOnlyBanner ? { householdId: household._id } : "skip",
	);
	const pagination = usePaginatedQuery(
		api.ingestion.listMessagesByHousehold,
		household ? { householdId: household._id } : "skip",
		{ initialNumItems: EMAIL_LIST_PAGE_SIZE },
	);

	const { results, status, loadMore } = pagination;
	const isLoadingInitial = status === "LoadingFirstPage";
	const isEmpty = !isLoadingInitial && results.length === 0;
	const messages = results.map(toEmailCardMessage);

	return (
		<ScreenScaffold
			header={
				<View className="gap-1">
					<Text style={typography.eyebrow}>Ingested emails</Text>
					<Text style={typography.title}>Emails</Text>
				</View>
			}
		>
			<View className="gap-4">
				{showReadOnlyBanner && access ? (
					<ReadOnlyBanner
						status={access.status}
						withheldCount={withheldCount}
					/>
				) : null}

				{household === undefined || isLoadingInitial ? (
					<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
						Loading emails...
					</Text>
				) : household === null ? (
					<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
						Create or join a household to review ingested emails.
					</Text>
				) : isEmpty ? (
					<Card className="items-center gap-3 px-5 py-8">
						<View
							className="items-center justify-center rounded-full"
							style={{
								backgroundColor: solenneColors.oatLight,
								height: 48,
								width: 48,
							}}
						>
							<Feather
								name="corner-up-right"
								size={20}
								color={solenneColors.espresso75}
							/>
						</View>
						<Text style={typography.eyebrow}>No emails yet</Text>
						<Text className="text-espresso font-display text-[18px] leading-[24px] text-center">
							Forward your first email
						</Text>
						<Text className="text-espresso-50 font-body text-center text-[14px] leading-[20px]">
							Send any email to your Solenne address and we'll pull out anything
							worth tracking.
						</Text>
						{forwardingInbox?.forwardingAddress ? (
							<View className="w-full pt-1">
								<ForwardingHint address={forwardingInbox.forwardingAddress} />
							</View>
						) : null}
						<Pressable
							accessibilityRole="button"
							onPress={() => {
								trackEvent("gmail_setup_opened", { source: "emails_empty" });
								router.push("/forwarding");
							}}
							className="items-center flex-row gap-1 pt-1"
						>
							<Text className="text-espresso-75 font-body-medium text-[13px] leading-[18px]">
								Set up auto-forwarding (on the web)
							</Text>
							<Feather
								name="arrow-up-right"
								size={14}
								color={solenneColors.espresso75}
							/>
						</Pressable>
					</Card>
				) : (
					<Card padding="none" className="overflow-hidden">
						{messages.map((message, index) => (
							<Fragment key={message._id}>
								{index > 0 ? <Separator /> : null}
								<EmailCard
									message={message}
									onPress={() =>
										router.push({
											pathname: "/emails/[messageId]",
											params: { messageId: message._id, from: "emails" },
										})
									}
								/>
							</Fragment>
						))}
					</Card>
				)}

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
		</ScreenScaffold>
	);
};
