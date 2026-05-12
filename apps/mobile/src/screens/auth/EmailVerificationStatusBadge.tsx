import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

export type EmailVerificationStatus =
	| "awaiting-code"
	| "verifying"
	| "success"
	| "error";

type EmailVerificationStatusBadgeProps = {
	status: EmailVerificationStatus;
};

const statusCopy: Record<EmailVerificationStatus, string> = {
	"awaiting-code": "Code sent",
	verifying: "Verifying",
	success: "Verified",
	error: "Link invalid",
};

const iconNames: Record<
	EmailVerificationStatus,
	keyof typeof Ionicons.glyphMap
> = {
	"awaiting-code": "mail-outline",
	verifying: "sync-outline",
	success: "checkmark-circle-outline",
	error: "mail-unread-outline",
};

const statusColors: Record<
	EmailVerificationStatus,
	{ backgroundColor: string; borderColor: string; color: string }
> = {
	"awaiting-code": {
		backgroundColor: mixColor(solenneColors.sage, 0.08),
		borderColor: mixColor(solenneColors.sage, 0.2),
		color: solenneColors.sage,
	},
	verifying: {
		backgroundColor: mixColor(solenneColors.sage, 0.08),
		borderColor: mixColor(solenneColors.sage, 0.2),
		color: solenneColors.sage,
	},
	success: {
		backgroundColor: mixColor(solenneColors.sage, 0.12),
		borderColor: mixColor(solenneColors.sage, 0.3),
		color: solenneColors.sage,
	},
	error: {
		backgroundColor: mixColor(solenneColors.typeDeadline, 0.08),
		borderColor: mixColor(solenneColors.typeDeadline, 0.25),
		color: solenneColors.typeDeadline,
	},
};

export const EmailVerificationStatusBadge = ({
	status,
}: EmailVerificationStatusBadgeProps) => {
	const colors = statusColors[status];

	return (
		<View
			className="items-center self-start rounded-full border flex-row gap-2 px-3 py-1"
			style={{
				backgroundColor: colors.backgroundColor,
				borderColor: colors.borderColor,
			}}
		>
			<Ionicons name={iconNames[status]} size={14} color={colors.color} />
			<Text
				className="font-mono-bold text-[11px] uppercase"
				style={{ color: colors.color }}
			>
				{statusCopy[status]}
			</Text>
		</View>
	);
};
