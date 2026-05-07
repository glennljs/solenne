import { Feather } from "@expo/vector-icons";
import { type ComponentProps, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";

export type SettingsFeatherIconName = ComponentProps<typeof Feather>["name"];
type SettingsRowTone = "neutral" | "danger" | "accent";

type SettingsRowProps = {
	icon?: SettingsFeatherIconName;
	iconBackground?: string;
	iconColor?: string;
	label: string;
	description?: string;
	value?: string;
	rightSlot?: ReactNode;
	onPress?: () => void;
	disabled?: boolean;
	showChevron?: boolean;
	tone?: SettingsRowTone;
};

export const SettingsRow = ({
	icon,
	iconBackground,
	iconColor,
	label,
	description,
	value,
	rightSlot,
	onPress,
	disabled,
	showChevron,
	tone = "neutral"
}: SettingsRowProps) => {
	const labelColor =
		tone === "danger"
			? solenneColors.typeDeadline
			: tone === "accent"
				? solenneColors.sageDark
				: solenneColors.espresso;

	const content = (
		<View style={[styles.row, !icon ? styles.rowNoIcon : null]}>
			{icon ? (
				<View
					style={[
						styles.iconWrap,
						{ backgroundColor: iconBackground ?? solenneColors.oatLight }
					]}
				>
					<Feather name={icon} size={15} color={iconColor ?? solenneColors.espresso} />
				</View>
			) : null}
			<View style={styles.body}>
				<Text style={[styles.label, { color: labelColor }]} numberOfLines={1}>
					{label}
				</Text>
				{description ? (
					<Text style={styles.description} numberOfLines={2}>
						{description}
					</Text>
				) : null}
			</View>
			<View style={styles.trailing}>
				{value ? (
					<Text style={styles.value} numberOfLines={1}>
						{value}
					</Text>
				) : null}
				{rightSlot}
				{showChevron ? (
					<Feather name="chevron-right" size={18} color={solenneColors.stone} />
				) : null}
			</View>
		</View>
	);

	if (!onPress) {
		return <View style={styles.container}>{content}</View>;
	}

	return (
		<Pressable
			accessibilityRole="button"
			disabled={disabled}
			onPress={onPress}
			style={({ pressed }) => [
				styles.container,
				pressed && !disabled ? styles.pressed : null
			]}
		>
			{content}
		</Pressable>
	);
};

const styles = StyleSheet.create({
	container: {
		backgroundColor: "transparent"
	},
	pressed: {
		backgroundColor: solenneColors.oatLight
	},
	row: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[3],
		minHeight: 48,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	rowNoIcon: {
		paddingLeft: solenneSpacing[4]
	},
	iconWrap: {
		alignItems: "center",
		borderRadius: 8,
		height: 28,
		justifyContent: "center",
		width: 28
	},
	body: {
		flex: 1,
		gap: 2
	},
	label: {
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 15,
		lineHeight: 20
	},
	description: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	},
	trailing: {
		alignItems: "center",
		flexDirection: "row",
		flexShrink: 0,
		gap: solenneSpacing[2]
	},
	value: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 14,
		lineHeight: 18,
		maxWidth: 180
	}
});
