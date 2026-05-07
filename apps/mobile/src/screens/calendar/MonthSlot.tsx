import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

type MonthSlotProps = {
	children: ReactNode;
};

export const MonthSlot = ({ children }: MonthSlotProps) => (
	<View style={styles.slot}>{children}</View>
);

const styles = StyleSheet.create({
	slot: {
		alignItems: "center",
		flex: 1,
		minWidth: 0
	}
});
