import type { ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { solenneColors, solenneSpacing } from "@/design/tokens";

type ScreenScaffoldProps = {
	children: ReactNode;
};

export const ScreenScaffold = ({ children }: ScreenScaffoldProps) => (
	<ScrollView
		contentContainerStyle={styles.content}
		contentInsetAdjustmentBehavior="automatic"
		showsVerticalScrollIndicator={false}
		style={styles.scroll}
	>
		{children}
	</ScrollView>
);

const styles = StyleSheet.create({
	scroll: {
		backgroundColor: solenneColors.cream,
		flex: 1
	},
	content: {
		alignItems: "stretch",
		gap: solenneSpacing[5],
		paddingBottom: solenneSpacing[10] * 3,
		paddingHorizontal: solenneSpacing[4],
		paddingTop: solenneSpacing[3],
		width: "100%"
	}
});
