import { StyleSheet, View } from "react-native";

type SeparatorProps = {
	orientation?: "horizontal" | "vertical";
};

export const Separator = ({ orientation = "horizontal" }: SeparatorProps) => (
	<View
		className={orientation === "horizontal" ? "w-full bg-oat" : "h-full bg-oat"}
		style={
			orientation === "horizontal"
				? { height: StyleSheet.hairlineWidth }
				: { width: StyleSheet.hairlineWidth }
		}
	/>
);
