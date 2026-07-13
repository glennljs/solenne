import { Feather } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

import { EmailStatusChip } from "./EmailStatusChip";

export type EmailCardMessage = {
	_id: string;
	status:
		| "received"
		| "processed"
		| "needsReview"
		| "archived"
		| "error"
		| "capped"
		| "withheld";
	subject?: string | null;
	snippet?: string | null;
	dateLabel: string;
	extractionRun: {
		status: "running" | "completed" | "failed";
		candidateCount: number;
		noExtractionReason?:
			| "no_relevance_found"
			| "no_actionable_items_found"
			| "insufficient_content"
			| "unclear_or_ambiguous"
			| "no_candidates_found"
			| "other";
	} | null;
	isExtractionProcessing: boolean;
	pendingCount: number;
	promotedCount: number;
	dismissedCount: number;
	hasAttachments: boolean;
	attachmentCount: number;
};

type EmailCardProps = {
	message: EmailCardMessage;
	onPress: () => void;
};

const stripGreeting = (snippet: string | null | undefined) => {
	if (!snippet) return "";
	const trimmed = snippet.trim();
	const greetingPattern =
		/^(dear|hi|hello|hey|good (morning|afternoon|evening))[^,\n]*[,:]?\s*/i;
	const withoutGreeting = trimmed.replace(greetingPattern, "").trim();
	return withoutGreeting.length > 0 ? withoutGreeting : trimmed;
};

export const EmailCard = ({ message, onPress }: EmailCardProps) => {
	const subject = message.subject?.trim() ? message.subject : "(no subject)";
	const snippet = stripGreeting(message.snippet);

	const hasCandidates =
		message.pendingCount + message.promotedCount + message.dismissedCount > 0;
	const runFailed =
		message.extractionRun?.status === "failed" || message.status === "error";
	const runCompletedEmpty =
		!hasCandidates &&
		(message.extractionRun?.status === "completed" ||
			message.status === "processed" ||
			message.status === "needsReview");

	// Pick a single most-informative status chip to keep the row compact. The
	// empty/failed fallbacks hint that opening the email offers a reprocess.
	const primaryChip =
		message.status === "withheld"
			? { tone: "withheld" as const, label: "Held — subscribe" }
			: message.isExtractionProcessing
				? { tone: "processing" as const, label: "Processing" }
				: message.pendingCount > 0
					? {
							tone: "pending" as const,
							label: `${message.pendingCount} pending`,
						}
					: message.promotedCount > 0
						? {
								tone: "added" as const,
								label: `${message.promotedCount} added`,
							}
						: message.dismissedCount > 0
							? {
									tone: "dismissed" as const,
									label: `${message.dismissedCount} dismissed`,
								}
							: runFailed
								? { tone: "failed" as const, label: "Failed" }
								: runCompletedEmpty
									? { tone: "dismissed" as const, label: "No items found" }
									: null;

	// Leading dot for at-a-glance status.
	const dotColor =
		message.status === "withheld"
			? solenneColors.espresso50
			: message.isExtractionProcessing
				? solenneColors.typePayment
				: message.pendingCount > 0
					? solenneColors.typePayment
					: message.promotedCount > 0
						? solenneColors.sageDark
						: null;

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={subject}
			onPress={onPress}
			className="active:bg-oat-light px-4 py-3"
		>
			<View className="flex-row items-center gap-3">
				<View className="w-[8px] items-center justify-center">
					{dotColor ? (
						<View
							style={{
								width: 7,
								height: 7,
								borderRadius: 999,
								backgroundColor: dotColor,
							}}
						/>
					) : null}
				</View>

				<View className="flex-1 gap-1">
					<View className="flex-row gap-3" style={{ alignItems: "baseline" }}>
						<Text
							style={[{ fontFamily: fontFamilies.displayBold }]}
							className="text-espresso flex-1 shrink text-[16px] tracking-[-0.2px] leading-[21px]"
							numberOfLines={1}
						>
							{subject}
						</Text>
						<Text
							style={[{ fontFamily: fontFamilies.bodyRegular }]}
							className="text-espresso-50 shrink-0 text-[12px] leading-[16px]"
						>
							{message.dateLabel}
						</Text>
					</View>

					<View className="flex-row gap-2" style={{ alignItems: "center" }}>
						<Text
							style={[{ fontFamily: fontFamilies.bodyRegular }]}
							className="text-espresso-50 flex-1 shrink text-[13px] leading-[18px]"
							numberOfLines={1}
						>
							{snippet || " "}
						</Text>
						{message.hasAttachments ? (
							<View className="items-center flex-row gap-[2px] shrink-0">
								<Feather
									name="paperclip"
									size={11}
									color={solenneColors.espresso50}
								/>
								<Text
									style={[{ fontFamily: fontFamilies.bodyRegular }]}
									className="text-espresso-50 text-[11px] leading-[14px]"
								>
									{message.attachmentCount}
								</Text>
							</View>
						) : null}
						{primaryChip ? (
							<EmailStatusChip
								tone={primaryChip.tone}
								label={primaryChip.label}
							/>
						) : null}
					</View>
				</View>
			</View>
		</Pressable>
	);
};
