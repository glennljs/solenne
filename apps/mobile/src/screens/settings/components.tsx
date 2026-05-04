import { Feather } from "@expo/vector-icons";
import { Children, Fragment, type ComponentProps, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

type FeatherIconName = ComponentProps<typeof Feather>["name"];

type SettingsGroupProps = {
	title?: string;
	footer?: string;
	children: ReactNode;
};

export const SettingsGroup = ({ title, footer, children }: SettingsGroupProps) => {
	const items = Children.toArray(children).filter(Boolean);
	return (
		<View style={groupStyles.wrap}>
			{title ? <Text style={groupStyles.title}>{title.toUpperCase()}</Text> : null}
			<View style={groupStyles.card}>
				{items.map((child, index) => (
					<Fragment key={index}>
						{index > 0 ? <View style={groupStyles.divider} /> : null}
						{child}
					</Fragment>
				))}
			</View>
			{footer ? <Text style={groupStyles.footer}>{footer}</Text> : null}
		</View>
	);
};

type SettingsRowTone = "neutral" | "danger" | "accent";

type SettingsRowProps = {
	icon?: FeatherIconName;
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
		<View style={[rowStyles.row, !icon ? rowStyles.rowNoIcon : null]}>
			{icon ? (
				<View
					style={[
						rowStyles.iconWrap,
						{ backgroundColor: iconBackground ?? solenneColors.oatLight }
					]}
				>
					<Feather
						name={icon}
						size={15}
						color={iconColor ?? solenneColors.espresso}
					/>
				</View>
			) : null}
			<View style={rowStyles.body}>
				<Text style={[rowStyles.label, { color: labelColor }]} numberOfLines={1}>
					{label}
				</Text>
				{description ? (
					<Text style={rowStyles.description} numberOfLines={2}>
						{description}
					</Text>
				) : null}
			</View>
			<View style={rowStyles.trailing}>
				{value ? (
					<Text style={rowStyles.value} numberOfLines={1}>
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
		return <View style={rowStyles.container}>{content}</View>;
	}

	return (
		<Pressable
			accessibilityRole="button"
			disabled={disabled}
			onPress={onPress}
			style={({ pressed }) => [
				rowStyles.container,
				pressed && !disabled ? rowStyles.pressed : null
			]}
		>
			{content}
		</Pressable>
	);
};

type SettingsToggleRowProps = {
	icon?: FeatherIconName;
	iconBackground?: string;
	iconColor?: string;
	label: string;
	description?: string;
	value: boolean;
	onChange: (value: boolean) => void;
	disabled?: boolean;
};

export const SettingsToggleRow = ({
	icon,
	iconBackground,
	iconColor,
	label,
	description,
	value,
	onChange,
	disabled
}: SettingsToggleRowProps) => (
	<SettingsRow
		icon={icon}
		iconBackground={iconBackground}
		iconColor={iconColor}
		label={label}
		description={description}
		rightSlot={
			<MockToggle value={value} onChange={onChange} disabled={disabled} />
		}
	/>
);

type MockToggleProps = {
	value: boolean;
	onChange: (value: boolean) => void;
	disabled?: boolean;
};

const MockToggle = ({ value, onChange, disabled }: MockToggleProps) => (
	<Pressable
		accessibilityRole="switch"
		accessibilityState={{ checked: value, disabled: !!disabled }}
		disabled={disabled}
		onPress={() => onChange(!value)}
		style={[
			toggleStyles.track,
			value ? toggleStyles.trackOn : toggleStyles.trackOff,
			disabled ? toggleStyles.disabled : null
		]}
	>
		<View style={[toggleStyles.thumb, value ? toggleStyles.thumbOn : toggleStyles.thumbOff]} />
	</Pressable>
);

type SettingsSubScreenProps = {
	children: ReactNode;
};

export const SettingsSubScreen = ({ children }: SettingsSubScreenProps) => (
	<ScrollView
		contentContainerStyle={subScreenStyles.content}
		contentInsetAdjustmentBehavior="automatic"
		showsVerticalScrollIndicator={false}
		style={subScreenStyles.scroll}
	>
		{children}
	</ScrollView>
);

const groupStyles = StyleSheet.create({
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

const rowStyles = StyleSheet.create({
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

const toggleStyles = StyleSheet.create({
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

const subScreenStyles = StyleSheet.create({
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
