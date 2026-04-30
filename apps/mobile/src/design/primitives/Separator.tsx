import { StyleSheet, View } from "react-native";

import { solenneColors } from "@/design/tokens";

type SeparatorProps = {
	orientation?: "horizontal" | "vertical";
};

export const Separator = ({ orientation = "horizontal" }: SeparatorProps) => (
	<View style={orientation === "horizontal" ? styles.horizontal : styles.vertical} />
);

const styles = StyleSheet.create({
	horizontal: {
		backgroundColor: solenneColors.oat,
		height: StyleSheet.hairlineWidth,
		width: "100%"
	},
	vertical: {
		backgroundColor: solenneColors.oat,
		height: "100%",
		width: StyleSheet.hairlineWidth
	}
});
