import { Pressable, StyleSheet, View } from "react-native";

import { mixColor, solenneColors, solenneRadii } from "@/design/tokens";

type MockToggleProps = {
	value: boolean;
	onChange: (value: boolean) => void;
	disabled?: boolean;
};

export const MockToggle = ({ value, onChange, disabled }: MockToggleProps) => (
	<Pressable
		accessibilityRole="switch"
		accessibilityState={{ checked: value, disabled: !!disabled }}
		disabled={disabled}
		onPress={() => onChange(!value)}
		style={[
			styles.track,
			value ? styles.trackOn : styles.trackOff,
			disabled ? styles.disabled : null
		]}
	>
		<View style={[styles.thumb, value ? styles.thumbOn : styles.thumbOff]} />
	</Pressable>
);

const styles = StyleSheet.create({
	track: {
		borderRadius: solenneRadii.full,
		height: 30,
		justifyContent: "center",
		paddingHorizontal: 2,
		width: 50
	},
	trackOn: {
		backgroundColor: solenneColors.sage
	},
	trackOff: {
		backgroundColor: mixColor(solenneColors.stone, 0.4)
	},
	thumb: {
		backgroundColor: solenneColors.surface,
		borderRadius: solenneRadii.full,
		height: 26,
		shadowColor: solenneColors.espresso,
		shadowOffset: { width: 0, height: 1 },
		shadowOpacity: 0.12,
		shadowRadius: 2,
		width: 26
	},
	thumbOn: {
		alignSelf: "flex-end"
	},
	thumbOff: {
		alignSelf: "flex-start"
	},
	disabled: {
		opacity: 0.5
	}
});
