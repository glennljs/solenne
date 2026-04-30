import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

type AvatarProps = {
	initials: string;
	size?: "sm" | "md" | "lg";
};

export const Avatar = ({ initials, size = "md" }: AvatarProps) => (
	<View style={[styles.avatar, sizes[size]]}>
		<Text style={[styles.initials, textSizes[size]]}>{initials.slice(0, 2)}</Text>
	</View>
);

const styles = StyleSheet.create({
	avatar: {
		alignItems: "center",
		backgroundColor: solenneColors.sageLight,
		borderRadius: 999,
		justifyContent: "center"
	},
	initials: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyBold
	}
});

const sizes = StyleSheet.create({
	sm: { height: 24, width: 24 },
	md: { height: 32, width: 32 },
	lg: { height: 44, width: 44 }
});

const textSizes = StyleSheet.create({
	sm: { fontSize: 11 },
	md: { fontSize: 12 },
	lg: { fontSize: 16 }
});
