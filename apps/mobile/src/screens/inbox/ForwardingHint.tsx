import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

type ForwardingHintProps = {
	address: string;
};

export const ForwardingHint = ({ address }: ForwardingHintProps) => (
	<View style={styles.card}>
		<View style={styles.left}>
			<Text style={styles.eyebrow}>Forward emails to</Text>
			<Text style={styles.address} numberOfLines={1} ellipsizeMode="middle">
				{address}
			</Text>
		</View>
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`Copy forwarding address ${address}`}
			style={styles.copyButton}
		>
			<Feather name="copy" size={14} color={solenneColors.sageDark} />
			<Text style={styles.copyText}>Copy</Text>
		</Pressable>
	</View>
);

const styles = StyleSheet.create({
	card: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[2]
	},
	left: {
		flex: 1,
		flexShrink: 1,
		gap: 1
	},
	eyebrow: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 10,
		letterSpacing: 0.8,
		textTransform: "uppercase"
	},
	address: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 12,
		lineHeight: 16
	},
	copyButton: {
		alignItems: "center",
		backgroundColor: mixColor(solenneColors.sage, 0.12),
		borderRadius: solenneRadii.full,
		flexDirection: "row",
		flexShrink: 0,
		gap: 4,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: 6
	},
	copyText: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	}
});
