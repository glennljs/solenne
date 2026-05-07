import { Feather } from "@expo/vector-icons";
import { Fragment } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneSpacing } from "@/design/tokens";

import type { MessageView } from "./data";
import { EmailCandidateRow } from "./EmailCandidateRow";

type EmailCandidatesSectionProps = {
	candidates: MessageView["candidates"];
};

export const EmailCandidatesSection = ({ candidates }: EmailCandidatesSectionProps) => {
	if (candidates.length === 0) {
		return (
			<View
				className="rounded-lg border border-dashed gap-3 px-4 py-4"
				style={{ borderColor: mixColor(solenneColors.stone, 0.5) }}
			>
				<Text style={[{ fontFamily: fontFamilies.bodyRegular }]} className="text-espresso-50 text-[13px] leading-[18px]">
					Solenne didn't find anything actionable in this email.
				</Text>
				<Pressable
					accessibilityRole="button"
					className="items-center self-start bg-surface border border-oat rounded-full flex-row gap-[6px] px-3 py-[6px] active:opacity-70"
				>
					<Feather name="flag" size={12} color={solenneColors.espresso75} />
					<Text style={[{ fontFamily: fontFamilies.bodyMedium }]} className="text-espresso-75 text-[12px] leading-[16px]">
						Solenne missed something
					</Text>
				</Pressable>
			</View>
		);
	}

	const pendingCount = candidates.filter((c) => c.status === "pendingReview").length;
	const headerLabel =
		pendingCount > 0
			? `Review ${pendingCount} item${pendingCount === 1 ? "" : "s"}`
			: "Extracted items";

	return (
		<View>
			<View className="pb-2 px-1">
				<Text style={[{ fontFamily: fontFamilies.bodyBold }]} className="text-espresso-75 text-[11px] tracking-[1.4px] uppercase">
					{headerLabel}
				</Text>
			</View>
			<Card padding="none" className="overflow-hidden">
				{candidates.map((candidate, index) => (
					<Fragment key={candidate._id}>
						{index > 0 ? (
							<View
								className="bg-oat mx-4"
								style={{ height: StyleSheet.hairlineWidth }}
							/>
						) : null}
						<EmailCandidateRow candidate={candidate} />
					</Fragment>
				))}
			</Card>
		</View>
	);
};
