import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

import type {
	EmailReprocessControlsState,
	ReprocessBanner,
} from "./emailReprocess";

export const EmailReprocessButton = ({
	reprocess,
}: {
	reprocess: EmailReprocessControlsState;
}) => {
	if (!reprocess.available) return null;
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel="Reprocess email"
			accessibilityState={{ disabled: reprocess.disabled }}
			disabled={reprocess.disabled}
			onPress={reprocess.openSheet}
			className="items-center self-start flex-row gap-[6px] active:opacity-70"
			style={reprocess.disabled ? { opacity: 0.5 } : undefined}
		>
			<Feather name="refresh-cw" size={13} color={solenneColors.sageDark} />
			<Text className="text-sage-dark font-body-medium text-[12px] leading-[16px]">
				Reprocess email
			</Text>
		</Pressable>
	);
};

export const EmailReprocessProgress = () => (
	<View className="items-center flex-row gap-2">
		<ActivityIndicator size="small" color={solenneColors.typePayment} />
		<Text className="text-espresso-75 font-body-medium text-[13px] leading-[18px]">
			Reprocessing email...
		</Text>
	</View>
);

const BANNER_STYLES: Record<
	ReprocessBanner["kind"],
	{ backgroundColor: string; borderColor: string; textColor: string }
> = {
	success: {
		backgroundColor: mixColor(solenneColors.sage, 0.12),
		borderColor: mixColor(solenneColors.sage, 0.4),
		textColor: solenneColors.espresso,
	},
	info: {
		backgroundColor: mixColor(solenneColors.oat, 0.4),
		borderColor: solenneColors.oat,
		textColor: solenneColors.espresso75,
	},
	billing: {
		backgroundColor: mixColor(solenneColors.typePayment, 0.1),
		borderColor: mixColor(solenneColors.typePayment, 0.32),
		textColor: solenneColors.espresso75,
	},
	error: {
		backgroundColor: "#fff7f4",
		borderColor: "#d8aaa1",
		textColor: "#9b3d32",
	},
};

export const EmailReprocessBanner = ({
	banner,
}: {
	banner: ReprocessBanner | null;
}) => {
	const router = useRouter();
	if (!banner) return null;
	const style = BANNER_STYLES[banner.kind];
	return (
		<View
			className="rounded-lg border gap-1 px-3 py-2"
			style={{
				backgroundColor: style.backgroundColor,
				borderColor: style.borderColor,
			}}
		>
			<Text
				className="font-body text-[12px] leading-[17px]"
				style={{ color: style.textColor }}
			>
				{banner.message}
			</Text>
			{banner.kind === "billing" ? (
				<Pressable
					accessibilityRole="button"
					onPress={() => router.push("/settings/billing")}
					className="items-center flex-row gap-1"
				>
					<Text className="text-sage-dark font-body-medium text-[12px] leading-[17px]">
						Manage billing
					</Text>
					<Feather
						name="arrow-up-right"
						size={13}
						color={solenneColors.sageDark}
					/>
				</Pressable>
			) : null}
		</View>
	);
};
