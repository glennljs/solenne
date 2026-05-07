import type { ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { solenneColors, solenneSpacing } from "@/design/tokens";

type SettingsSubScreenProps = {
	children: ReactNode;
};

export const SettingsSubScreen = ({ children }: SettingsSubScreenProps) => (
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
		gap: solenneSpacing[5],
		paddingBottom: solenneSpacing[10] * 2,
		paddingHorizontal: solenneSpacing[4],
		paddingTop: solenneSpacing[4]
	}
});
