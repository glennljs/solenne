import { StyleSheet, View } from "react-native";

type SeparatorProps = {
	orientation?: "horizontal" | "vertical";
};

export const Separator = ({ orientation = "horizontal" }: SeparatorProps) => (
	<View
		style={orientation === "horizontal" ? styles.horizontal : styles.vertical}
		className={
			orientation === "horizontal" ? "w-full bg-oat" : "h-full bg-oat"
		}
	/>
);

const styles = StyleSheet.create({
	horizontal: {
		height: StyleSheet.hairlineWidth
	},
	vertical: {
		width: StyleSheet.hairlineWidth
	}
});
