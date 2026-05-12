import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { fontFamilies } from "@/design/fonts";
import { Button, Textarea } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess } from "@/lib/haptics";

type EmailExtractionFeedbackProps = {
	messageId: Id<"messages">;
	alreadySubmitted: boolean;
};

export const EmailExtractionFeedback = ({
	messageId,
	alreadySubmitted,
}: EmailExtractionFeedbackProps) => {
	const flagMissedExtraction = useMutation(api.ingestion.flagMissedExtraction);
	const [open, setOpen] = useState(false);
	const [comment, setComment] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [submitted, setSubmitted] = useState(alreadySubmitted);
	const [error, setError] = useState<string | null>(null);

	if (submitted) {
		return (
			<View className="items-center flex-row gap-[6px]">
				<Feather name="check" size={13} color={solenneColors.sage} />
				<Text
					style={[{ fontFamily: fontFamilies.bodyRegular }]}
					className="text-espresso-50 text-[12px] leading-[16px]"
				>
					Thanks. Your feedback helps improve future extractions.
				</Text>
			</View>
		);
	}

	if (!open) {
		return (
			<Pressable
				accessibilityRole="button"
				className="items-center self-start flex-row gap-[6px] active:opacity-70"
				onPress={() => setOpen(true)}
			>
				<Feather
					name="message-square"
					size={13}
					color={solenneColors.sageDark}
				/>
				<Text
					style={[{ fontFamily: fontFamilies.bodyMedium }]}
					className="text-sage-dark text-[12px] leading-[16px]"
				>
					Should we have found something?
				</Text>
			</Pressable>
		);
	}

	const handleSubmit = async () => {
		if (submitting) return;
		const trimmed = comment.trim();
		try {
			setSubmitting(true);
			setError(null);
			await flagMissedExtraction({
				messageId,
				comment: trimmed ? trimmed : undefined,
			});
			trackEvent("missed_extraction_feedback_submitted", {
				hasComment: trimmed.length > 0,
			});
			hapticSuccess();
			setSubmitted(true);
		} catch (_error) {
			setError("Couldn't send feedback. Try again.");
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<View className="gap-3">
			<View className="gap-1">
				<Text className="text-espresso font-body-bold text-[13px] leading-[18px]">
					What did we miss?
				</Text>
				<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
					Tell us what you expected. We'll use it to improve future extractions.
				</Text>
			</View>
			<Textarea
				placeholder="e.g. There's a permission slip due Friday."
				value={comment}
				onChangeText={(text) => {
					setComment(text);
					if (error) setError(null);
				}}
			/>
			{error ? (
				<Text className="text-[#a14545] font-body text-[12px] leading-[16px]">
					{error}
				</Text>
			) : null}
			<View className="flex-row gap-2">
				<Button
					size="sm"
					isLoading={submitting}
					onPress={() => {
						void handleSubmit();
					}}
				>
					Send feedback
				</Button>
				<Button
					size="sm"
					variant="ghost"
					disabled={submitting}
					onPress={() => {
						setOpen(false);
						setError(null);
					}}
				>
					Cancel
				</Button>
			</View>
		</View>
	);
};
