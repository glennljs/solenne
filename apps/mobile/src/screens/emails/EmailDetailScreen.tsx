import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { useApprovalPaywallGate } from "@/billing/useApprovalPaywallGate";
import { usePlanningWriteGate } from "@/billing/usePlanningWriteGate";
import { api } from "@/convex/api";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneSpacing } from "@/design/tokens";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";
import { HeaderBackButton } from "@/navigation/HeaderBackButton";
import { useMobileRatingPrompt } from "@/screens/useMobileRatingPrompt";
import { useTaskNavigator } from "@/screens/useTaskNavigator";

import { EmailBodyViewer } from "./EmailBodyViewer";
import { EmailCandidatesSection } from "./EmailCandidatesSection";
import { registerReprocessResolver } from "./reprocessRouteResolvers";
import { useEmailReprocess } from "./useEmailReprocess";

type EmailDetailScreenProps = {
	messageId: string;
	from?: "inbox" | "emails";
	highlight?: string;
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

export const EmailDetailScreen = ({
	messageId,
	from,
	highlight,
}: EmailDetailScreenProps) => {
	const message = useQuery(
		api.ingestion.getMessageForReview,
		messageId ? { messageId: messageId as Id<"messages"> } : "skip",
	);
	const approveCandidate = useMutation(api.ingestion.approveCandidate);
	const dismissCandidate = useMutation(api.ingestion.dismissCandidate);
	const { openCandidateTask, openItemTask } = useTaskNavigator();
	const { ensureCanWrite, handleWriteError } = usePlanningWriteGate();
	const { runApproval } = useApprovalPaywallGate();
	const maybeRequestReview = useMobileRatingPrompt();
	const [inflightCandidateId, setInflightCandidateId] =
		useState<Id<"extractionCandidates"> | null>(null);
	const [candidateError, setCandidateError] = useState<string | null>(null);
	const router = useRouter();
	const reprocess = useEmailReprocess({
		messageId: messageId as Id<"messages">,
		status: message?.status,
		isExtractionProcessing: message?.isExtractionProcessing ?? false,
	});
	// The guidance form is a modal route (like /task); it hands the collected
	// guidance back through a one-shot resolver and this screen runs the call.
	const openReprocessSheet = () => {
		const resolverId = registerReprocessResolver((guidance) => {
			void reprocess.submit(guidance);
		});
		router.push({ pathname: "/reprocess-email", params: { resolverId } });
	};
	const reprocessControls = {
		available: reprocess.available,
		disabled: reprocess.disabled,
		isReprocessing: reprocess.isReprocessing,
		banner: reprocess.banner,
		newCandidateIds: reprocess.newCandidateIds,
		openSheet: openReprocessSheet,
	};

	if (message === undefined) {
		return (
			<View className="flex-1 items-center justify-center py-12">
				<ActivityIndicator size="large" color={solenneColors.espresso50} />
			</View>
		);
	}

	if (message === null) {
		return (
			<View className="gap-4">
				<Text
					style={[{ fontFamily: fontFamilies.bodyRegular }]}
					className="text-espresso-50 text-[13px] leading-[18px]"
				>
					Email not found.
				</Text>
			</View>
		);
	}

	const subject = message.subject?.trim() ? message.subject : "(no subject)";
	const senderLabel = message.fromName?.trim() || message.fromAddress;
	const hasSenderMeta = Boolean(senderLabel || message.fromAddress);
	const showAddressLine =
		Boolean(message.fromAddress) && message.fromAddress !== senderLabel;
	const attachmentNames =
		message.attachmentDescriptors?.map(
			(attachment) =>
				attachment.filename ?? attachment.contentType ?? "attachment",
		) ?? [];

	return (
		<View className="gap-4">
			<Stack.Screen
				options={{
					title: subject,
					...(from === "inbox"
						? {
								headerBackVisible: false,
								headerLeft: () => <HeaderBackButton title="Inbox" />,
							}
						: {}),
				}}
			/>
			<View style={{ gap: 4 }}>
				<Text
					style={[{ fontFamily: fontFamilies.displayBold }]}
					className="text-espresso text-[24px] tracking-[-0.3px] leading-[30px]"
				>
					{subject}
				</Text>
				<View
					className="flex-row flex-wrap gap-1"
					style={{ alignItems: "baseline", marginTop: solenneSpacing[2] }}
				>
					{senderLabel ? (
						<Text
							style={[{ fontFamily: fontFamilies.bodyBold }]}
							className="text-espresso text-[14px] leading-[20px]"
						>
							{senderLabel}
						</Text>
					) : null}
					{hasSenderMeta ? (
						<Text
							style={[{ fontFamily: fontFamilies.bodyRegular }]}
							className="text-espresso-50 text-[13px] leading-[18px]"
						>
							·
						</Text>
					) : null}
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-50 text-[13px] leading-[18px]"
					>
						{formatFullDate(message.receivedAt)}
					</Text>
				</View>
				{showAddressLine ? (
					<Text
						style={[{ fontFamily: fontFamilies.monoRegular }]}
						className="text-espresso-50 text-[12px] leading-[16px]"
						numberOfLines={1}
					>
						{message.fromAddress}
					</Text>
				) : null}
				{message.toAddresses && message.toAddresses.length > 0 ? (
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-50 text-[12px] leading-[16px]"
						numberOfLines={2}
					>
						to {message.toAddresses.join(", ")}
					</Text>
				) : null}
			</View>

			{message.hasAttachments ? (
				<View
					className="items-center rounded-lg border flex-row flex-wrap gap-2 px-3 py-2"
					style={{
						backgroundColor: mixColor(solenneColors.oat, 0.4),
						borderColor: solenneColors.oat,
					}}
				>
					<Feather
						name="paperclip"
						size={13}
						color={solenneColors.espresso50}
					/>
					<Text
						style={[{ fontFamily: fontFamilies.bodyMedium }]}
						className="text-espresso-75 text-[12px] leading-[16px]"
					>
						{message.attachmentCount} attachment
						{message.attachmentCount === 1 ? "" : "s"}
					</Text>
					{attachmentNames.length > 0 ? (
						<Text
							style={[{ fontFamily: fontFamilies.monoRegular }]}
							className="text-espresso-50 shrink text-[11px] leading-[16px]"
							numberOfLines={1}
						>
							{attachmentNames.join(", ")}
						</Text>
					) : null}
				</View>
			) : null}

			{message.contentTruncated ? (
				<View
					className="rounded-lg border px-3 py-2"
					style={{
						backgroundColor: mixColor(solenneColors.typePayment, 0.1),
						borderColor: mixColor(solenneColors.typePayment, 0.32),
					}}
				>
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-75 text-[12px] leading-[16px]"
					>
						This email was truncated during ingestion — the body shown below may
						be incomplete.
					</Text>
				</View>
			) : null}

			<EmailBodyViewer
				normalizedHtml={message.normalizedHtml}
				normalizedText={message.normalizedText}
				highlight={highlight}
			/>

			{candidateError ? (
				<View className="rounded-lg border border-[#d8aaa1] bg-[#fff7f4] px-3 py-2">
					<Text className="text-[#9b3d32] font-body text-[13px] leading-[18px]">
						{candidateError}
					</Text>
				</View>
			) : null}

			<EmailCandidatesSection
				candidates={message.candidates}
				extractionRun={message.extractionRun}
				isExtractionProcessing={message.isExtractionProcessing}
				isWithheld={message.status === "withheld"}
				reprocess={reprocessControls}
				inflightCandidateId={inflightCandidateId}
				onReviewCandidate={(candidate) =>
					openCandidateTask(candidate, { source: "inbox" })
				}
				onOpenPromotedItem={(itemId) =>
					openItemTask(itemId, { source: "inbox" })
				}
				onApproveCandidate={(candidateId) => {
					if (inflightCandidateId) return;
					setCandidateError(null);
					setInflightCandidateId(candidateId);
					// Billing gating (blocked prompt, or the trial paywall for
					// never-trialed owners) is handled inside runApproval.
					void runApproval(
						() => approveCandidate({ candidateId }),
						"approve_candidate",
					)
						.then((outcome) => {
							if (outcome !== "completed") return;
							hapticSuccess();
							void maybeRequestReview();
						})
						.catch((error) => {
							setCandidateError(
								error instanceof Error
									? error.message
									: "Could not approve candidate.",
							);
						})
						.finally(() => setInflightCandidateId(null));
				}}
				onDismissCandidate={(candidateId) => {
					if (inflightCandidateId) return;
					if (!ensureCanWrite("dismiss_candidate")) return;
					setCandidateError(null);
					setInflightCandidateId(candidateId);
					void dismissCandidate({ candidateId })
						.then(() => {
							hapticWarning();
						})
						.catch((error) => {
							if (handleWriteError(error, "dismiss_candidate")) return;
							setCandidateError(
								error instanceof Error
									? error.message
									: "Could not dismiss candidate.",
							);
						})
						.finally(() => setInflightCandidateId(null));
				}}
			/>
		</View>
	);
};
