import { Feather } from "@expo/vector-icons";
import { type ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

type FeatherIconName = ComponentProps<typeof Feather>["name"];

type RowMetaProps = {
	icon: FeatherIconName;
	label: string;
	tone?: "muted" | "alert";
};

export const RowMeta = ({ icon, label, tone = "muted" }: RowMetaProps) => {
	const color = tone === "alert" ? solenneColors.typeDeadline : solenneColors.espresso50;
	return (
		<View style={styles.metaItem}>
			<Feather name={icon} size={11} color={color} />
			<Text style={[styles.metaText, { color }]} numberOfLines={1}>
				{label}
			</Text>
		</View>
	);
};

const styles = StyleSheet.create({
	metaItem: {
		alignItems: "center",
		flexDirection: "row",
		gap: 4
	},
	metaText: {
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	}
});
