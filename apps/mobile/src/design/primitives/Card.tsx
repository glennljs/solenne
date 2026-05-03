import type { ReactNode } from "react";
import {
	StyleSheet,
	View,
	type StyleProp,
	type ViewProps,
	type ViewStyle
} from "react-native";

import {
	solenneColors,
	solenneRadii,
	solenneShadows,
	solenneSpacing
} from "@/design/tokens";

type CardProps = ViewProps & {
	children: ReactNode;
	padding?: "none" | "sm" | "md" | "lg";
	style?: StyleProp<ViewStyle>;
};

export const Card = ({ children, padding = "md", style, ...viewProps }: CardProps) => (
	<View {...viewProps} style={[styles.card, cardPadding[padding], style]}>
		{children}
	</View>
);

const styles = StyleSheet.create({
	card: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.xl,
		borderWidth: 1,
		...solenneShadows.sm
	}
});

const cardPadding = StyleSheet.create({
	none: { padding: 0 },
	sm: { padding: solenneSpacing[3] },
	md: { padding: solenneSpacing[4] },
	lg: { padding: solenneSpacing[5] }
});
