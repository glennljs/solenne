import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { WITHHELD_RETENTION_DAYS } from "@solenne/constants";
import type { FunctionReturnType } from "convex/server";
import { useRouter } from "expo-router";
import { Fragment } from "react";
import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";

import type { api } from "@/convex/api";
import { fontFamilies } from "@/design/fonts";
import { Card } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";

import { EmailCandidateRow } from "./EmailCandidateRow";
import {
	EmailReprocessBanner,
	EmailReprocessButton,
	EmailReprocessProgress,
} from "./EmailReprocessControls";
import type { EmailReprocessControlsState } from "./emailReprocess";

type EmailDetail = NonNullable<
	FunctionReturnType<typeof api.ingestion.getMessageForReview>
>;

type EmailCandidatesSectionProps = {
	candidates: EmailDetail["candidates"];
	extractionRun: EmailDetail["extractionRun"];
	isExtractionProcessing: boolean;
	isWithheld: boolean;
	reprocess: EmailReprocessControlsState;
	inflightCandidateId: Id<"extractionCandidates"> | null;
	onApproveCandidate: (candidateId: Id<"extractionCandidates">) => void;
	onDismissCandidate: (candidateId: Id<"extractionCandidates">) => void;
	onReviewCandidate: (candidate: EmailDetail["candidates"][number]) => void;
	onOpenPromotedItem: (itemId: Id<"items">) => void;
};

type NoExtractionReason = NonNullable<
	EmailDetail["extractionRun"]
>["noExtractionReason"];

const NO_EXTRACTION_REASON_LABELS: Record<
	NonNullable<NoExtractionReason>,
	string
> = {
	no_relevance_found: "Email did not look relevant to household planning.",
	no_actionable_items_found: "No actionable household items found.",
	insufficient_content: "Not enough email content to extract items.",
	unclear_or_ambiguous: "No clear household items found.",
	no_candidates_found: "No extractable items found.",
	other: "No extractable items found.",
};

const getNoExtractionReasonLabel = (reason: NoExtractionReason | undefined) => {
	if (!reason) return "No extractable items found.";
	return NO_EXTRACTION_REASON_LABELS[reason] ?? "No extractable items found.";
};

export const EmailCandidatesSection = ({
	candidates,
	extractionRun,
	isExtractionProcessing,
	isWithheld,
	reprocess,
	inflightCandidateId,
	onApproveCandidate,
	onDismissCandidate,
	onReviewCandidate,
	onOpenPromotedItem,
}: EmailCandidatesSectionProps) => {
	const router = useRouter();
	if (candidates.length === 0) {
		// A withheld email was stored but never processed (read-only mode), so it
		// has no extraction run — show why instead of "no items found".
		if (isWithheld) {
			return (
				<View className="rounded-lg border border-oat bg-oat-light gap-2 px-4 py-4">
					<View className="items-center flex-row gap-2">
						<Feather name="lock" size={14} color={solenneColors.espresso50} />
						<Text
							style={[{ fontFamily: fontFamilies.bodyBold }]}
							className="text-espresso text-[13px] leading-[18px]"
						>
							Held — not processed yet
						</Text>
					</View>
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-75 text-[12px] leading-[17px]"
					>
						This email is saved but won't be turned into reminders, events, and
						tasks until you subscribe.
					</Text>
					<Pressable
						accessibilityRole="button"
						onPress={() => router.push("/settings/billing")}
						className="items-center flex-row gap-1 pt-1"
					>
						<Text className="text-sage-dark font-body-medium text-[13px] leading-[18px]">
							Subscribe to process it
						</Text>
						<Feather
							name="arrow-up-right"
							size={14}
							color={solenneColors.sageDark}
						/>
					</Pressable>
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-50 text-[12px] leading-[16px]"
					>
						Held emails are kept for {WITHHELD_RETENTION_DAYS} days.
					</Text>
				</View>
			);
		}
		if (isExtractionProcessing || reprocess.isReprocessing) {
			return (
				<View
					className="rounded-lg border border-dashed gap-2 px-4 py-4"
					style={{ borderColor: mixColor(solenneColors.stone, 0.5) }}
				>
					<View className="items-center flex-row gap-2">
						<ActivityIndicator size="small" color={solenneColors.typePayment} />
						<Text
							style={[{ fontFamily: fontFamilies.bodyMedium }]}
							className="text-espresso-75 text-[13px] leading-[18px]"
						>
							Processing email...
						</Text>
					</View>
					<Text
						style={[{ fontFamily: fontFamilies.bodyRegular }]}
						className="text-espresso-50 text-[12px] leading-[16px]"
					>
						Solenne is checking this email for household items.
					</Text>
				</View>
			);
		}
		return (
			<View
				className="rounded-lg border border-dashed gap-4 px-4 py-4"
				style={{ borderColor: mixColor(solenneColors.stone, 0.5) }}
			>
				<Text
					style={[{ fontFamily: fontFamilies.bodyRegular }]}
					className="text-espresso-50 text-[13px] leading-[18px]"
				>
					{getNoExtractionReasonLabel(extractionRun?.noExtractionReason)}
				</Text>
				<EmailReprocessBanner banner={reprocess.banner} />
				<EmailReprocessButton reprocess={reprocess} />
			</View>
		);
	}

	return (
		<View>
			<View className="items-center flex-row gap-2 pb-2 px-1">
				<Feather name="star" size={13} color={solenneColors.sage} />
				<Text
					style={[{ fontFamily: fontFamilies.bodyBold }]}
					className="text-espresso-75 text-[11px] tracking-[1.4px] uppercase"
				>
					Extracted items
				</Text>
				<View className="items-center justify-center rounded-full bg-oat-light min-w-5 h-5 px-[6px]">
					<Text className="text-espresso-75 font-body-medium text-[11px] leading-[14px]">
						{candidates.length}
					</Text>
				</View>
				<View className="flex-1 items-end">
					<EmailReprocessButton reprocess={reprocess} />
				</View>
			</View>
			{reprocess.isReprocessing ? (
				<View className="pb-2 px-1">
					<EmailReprocessProgress />
				</View>
			) : null}
			{reprocess.banner ? (
				<View className="pb-2">
					<EmailReprocessBanner banner={reprocess.banner} />
				</View>
			) : null}
			<Card padding="none" className="overflow-hidden">
				{candidates.map((candidate, index) => (
					<Fragment key={candidate._id}>
						{index > 0 ? (
							<View
								className="bg-oat mx-4"
								style={{ height: StyleSheet.hairlineWidth }}
							/>
						) : null}
						<EmailCandidateRow
							candidate={candidate}
							isBusy={inflightCandidateId === candidate._id}
							isNew={reprocess.newCandidateIds.has(candidate._id)}
							onApprove={onApproveCandidate}
							onDismiss={onDismissCandidate}
							onOpenCandidate={onReviewCandidate}
							onOpenPromotedItem={onOpenPromotedItem}
						/>
					</Fragment>
				))}
			</Card>
		</View>
	);
};
