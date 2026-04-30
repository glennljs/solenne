import type { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

type LabelProps = {
	children: ReactNode;
};

export const Label = ({ children }: LabelProps) => (
	<Text style={styles.label}>{children}</Text>
);

const styles = StyleSheet.create({
	label: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 13,
		letterSpacing: 0.1
	}
});
