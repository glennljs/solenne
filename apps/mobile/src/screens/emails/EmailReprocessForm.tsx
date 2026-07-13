import { Text, View } from "react-native";

import { Button, Textarea } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";

import { REPROCESS_GUIDANCE_MAX_LENGTH } from "./emailReprocess";

type EmailReprocessFormProps = {
	guidance: string;
	submitting: boolean;
	onGuidanceChange: (value: string) => void;
	onSubmit: () => void;
	onCancel: () => void;
};

export const EmailReprocessForm = ({
	guidance,
	submitting,
	onGuidanceChange,
	onSubmit,
	onCancel,
}: EmailReprocessFormProps) => (
	<View className="gap-3">
		<Text className="text-espresso-75 font-body text-[13px] leading-[18px]">
			Solenne will read this email again and add anything new it finds. Existing
			items are kept.
		</Text>
		<View className="gap-1">
			<Text className="text-espresso font-body-bold text-[13px] leading-[18px]">
				What should Solenne look for?{" "}
				<Text className="text-espresso-50 font-body">(optional)</Text>
			</Text>
			<Textarea
				placeholder="There's a permission slip due Friday."
				value={guidance}
				maxLength={REPROCESS_GUIDANCE_MAX_LENGTH}
				onChangeText={onGuidanceChange}
				// Explicit box styling: the sheet background is cream, so the
				// default surface-on-cream input reads as borderless.
				style={{
					backgroundColor: solenneColors.surface,
					borderColor: solenneColors.stone,
					borderRadius: 8,
					borderWidth: 1,
					paddingHorizontal: 16,
					paddingVertical: 14,
				}}
			/>
			<Text className="text-espresso-50 font-body self-end text-[12px] leading-[16px]">
				{guidance.length}/{REPROCESS_GUIDANCE_MAX_LENGTH}
			</Text>
		</View>
		<View className="flex-row gap-2">
			<Button size="sm" disabled={submitting} onPress={onSubmit}>
				Reprocess
			</Button>
			<Button
				size="sm"
				variant="ghost"
				disabled={submitting}
				onPress={onCancel}
			>
				Cancel
			</Button>
		</View>
	</View>
);
