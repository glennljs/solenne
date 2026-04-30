import { StyleSheet, Text, View } from "react-native";

import { solenneColors, solenneFonts } from "@/design/tokens";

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
		borderColor: solenneColors.oat,
		borderRadius: 999,
		borderWidth: 1,
		justifyContent: "center"
	},
	initials: {
		color: solenneColors.sageDark,
		fontFamily: solenneFonts.body,
		fontWeight: "700"
	}
});

const sizes = StyleSheet.create({
	sm: { height: 28, width: 28 },
	md: { height: 36, width: 36 },
	lg: { height: 48, width: 48 }
});

const textSizes = StyleSheet.create({
	sm: { fontSize: 11 },
	md: { fontSize: 13 },
	lg: { fontSize: 16 }
});
