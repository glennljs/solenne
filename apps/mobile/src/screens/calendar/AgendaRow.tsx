import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

import {
	formatCalendarItemTime,
	getTypeDotColor,
	type MobileCalendarItem
} from "./calendarUtils";

type AgendaRowProps = {
	item: MobileCalendarItem;
	compact?: boolean;
	isFirst?: boolean;
	onOpenItem: (item: MobileCalendarItem) => void;
};

export const AgendaRow = ({
	item,
	compact = false,
	isFirst = false,
	onOpenItem
}: AgendaRowProps) => {
	const time = formatCalendarItemTime(item);
	const typeColor = getTypeDotColor(item.type);

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`Open ${item.title}`}
			onPress={() => onOpenItem(item)}
			style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
		>
			<View style={styles.content}>
				<View style={styles.left}>
					<View style={[styles.dot, { backgroundColor: typeColor }]} />
					<Text style={styles.title} numberOfLines={1}>
						{item.title}
					</Text>
				</View>
				{time || item.location ? (
					<View style={styles.right}>
						{time ? (
							<View style={styles.metaItem}>
								<Feather name="clock" size={12} color={solenneColors.espresso50} />
								<Text style={styles.meta}>{time}</Text>
							</View>
						) : null}
						{item.location ? (
							<View style={styles.metaItem}>
								<Feather name="map-pin" size={12} color={solenneColors.espresso50} />
								<Text style={styles.meta} numberOfLines={1}>
									{item.location}
								</Text>
							</View>
						) : null}
					</View>
				) : null}
			</View>
		</Pressable>
	);
};

const styles = StyleSheet.create({
	row: {
		backgroundColor: solenneColors.surface,
		borderColor: mixColor(solenneColors.oat, 0.84, solenneColors.espresso50),
		borderRadius: 12,
		borderWidth: StyleSheet.hairlineWidth,
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[3]
	},
	rowPressed: {
		backgroundColor: solenneColors.surfaceHover
	},
	content: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[3],
		justifyContent: "space-between"
	},
	left: {
		alignItems: "center",
		flex: 1,
		flexDirection: "row",
		gap: solenneSpacing[2],
		minWidth: 0
	},
	dot: {
		borderRadius: solenneRadii.full,
		flexShrink: 0,
		height: 8,
		width: 8
	},
	title: {
		color: solenneColors.espresso,
		flex: 1,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 15,
		lineHeight: 20,
		minWidth: 0
	},
	right: {
		alignItems: "center",
		flexDirection: "row",
		flexShrink: 0,
		gap: solenneSpacing[3]
	},
	metaItem: {
		alignItems: "center",
		flexDirection: "row",
		gap: 4
	},
	meta: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 13,
		lineHeight: 17
	}
});
