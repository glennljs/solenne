import { Children, Fragment, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

type SettingsGroupProps = {
	title?: string;
	footer?: string;
	children: ReactNode;
};

export const SettingsGroup = ({ title, footer, children }: SettingsGroupProps) => {
	const items = Children.toArray(children).filter(Boolean);
	return (
		<View style={styles.wrap}>
			{title ? <Text style={styles.title}>{title.toUpperCase()}</Text> : null}
			<View style={styles.card}>
				{items.map((child, index) => (
					<Fragment key={index}>
						{index > 0 ? <View style={styles.divider} /> : null}
						{child}
					</Fragment>
				))}
			</View>
			{footer ? <Text style={styles.footer}>{footer}</Text> : null}
		</View>
	);
};

const styles = StyleSheet.create({
	wrap: {
		gap: solenneSpacing[2]
	},
	title: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 11,
		letterSpacing: 1.1,
		paddingHorizontal: solenneSpacing[3]
	},
	card: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.xl,
		borderWidth: 1,
		overflow: "hidden"
	},
	divider: {
		backgroundColor: solenneColors.oat,
		height: StyleSheet.hairlineWidth,
		marginLeft: 52
	},
	footer: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16,
		paddingHorizontal: solenneSpacing[3]
	}
});
