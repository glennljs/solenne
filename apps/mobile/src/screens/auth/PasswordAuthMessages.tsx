import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

type PasswordAuthMessagesProps = {
	error: string | null;
	info: string | null;
	submitting: boolean;
	canResend: boolean;
	errorTint: string;
	errorBorder: string;
	infoTint: string;
	infoBorder: string;
	onResendVerification: () => void;
};

export const PasswordAuthMessages = ({
	error,
	info,
	submitting,
	canResend,
	errorTint,
	errorBorder,
	infoTint,
	infoBorder,
	onResendVerification,
}: PasswordAuthMessagesProps) => (
	<>
		{error ? (
			<View
				accessibilityRole="alert"
				style={{ backgroundColor: errorTint, borderColor: errorBorder }}
				className="rounded-lg border px-4 py-3"
			>
				<Text
					className="font-body text-[14px] leading-[20px]"
					style={{ color: solenneColors.typeDeadline }}
				>
					{error}
				</Text>
			</View>
		) : null}

		{info ? (
			<View
				style={{ backgroundColor: infoTint, borderColor: infoBorder }}
				className="rounded-lg border gap-2 px-4 py-3"
			>
				<View className="items-start flex-row gap-2">
					<Ionicons
						name="mail-open-outline"
						size={18}
						color={solenneColors.sage}
					/>
					<Text
						accessibilityLiveRegion="polite"
						className="text-espresso flex-1 font-body text-[14px] leading-[21px]"
					>
						{info}
					</Text>
				</View>
				<Pressable
					accessibilityRole="button"
					disabled={submitting || !canResend}
					onPress={onResendVerification}
					className="self-start pl-[26px] py-1"
				>
					<Text className="text-espresso font-body-medium text-[13px] underline">
						Resend email
					</Text>
				</Pressable>
			</View>
		) : null}
	</>
);
