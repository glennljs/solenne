import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { solenneColors } from "@/design/tokens";

type SettingsSubScreenProps = {
	children: ReactNode;
};

export const SettingsSubScreen = ({ children }: SettingsSubScreenProps) => (
	<KeyboardAwareScrollView
		bottomOffset={24}
		contentContainerStyle={styles.content}
		contentInsetAdjustmentBehavior="automatic"
		keyboardShouldPersistTaps="handled"
		showsVerticalScrollIndicator={false}
		style={styles.scroll}
	>
		{children}
	</KeyboardAwareScrollView>
);

const styles = StyleSheet.create({
	scroll: {
		backgroundColor: solenneColors.cream,
		flex: 1,
	},
	content: {
		gap: 20,
		paddingBottom: 80,
		paddingHorizontal: 16,
		paddingTop: 16,
	},
});
