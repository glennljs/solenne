import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii } from "@/design/tokens";

import {
	MAX_DOTS_PER_DAY,
	formatLongDay,
	getTypeDotColor,
	type MobileCalendarItem
} from "./calendarUtils";
import { MonthSlot } from "./MonthSlot";

type MonthCellProps = {
	date: Date;
	isCurrentMonth: boolean;
	isToday: boolean;
	isSelected: boolean;
	items: MobileCalendarItem[];
	onSelect: () => void;
	onCreate: () => void;
};

export const MonthCell = ({
	date,
	isCurrentMonth,
	isToday,
	isSelected,
	items,
	onSelect,
	onCreate
}: MonthCellProps) => {
	const visibleDots = items.slice(0, MAX_DOTS_PER_DAY);
	const overflowCount = items.length - visibleDots.length;

	const numberStyle = [
		styles.dayNumber,
		!isCurrentMonth ? styles.dayNumberMuted : null,
		isToday && !isSelected ? styles.dayNumberToday : null,
		isSelected ? styles.dayNumberSelected : null
	];

	const numberContainerStyle = [
		styles.dayNumberContainer,
		isToday && !isSelected ? styles.dayNumberContainerToday : null,
		isSelected ? styles.dayNumberContainerSelected : null
	];

	return (
		<MonthSlot>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={formatLongDay(date)}
				accessibilityState={{ selected: isSelected }}
				onLongPress={onCreate}
				onPress={onSelect}
				style={({ pressed }) => [
					styles.cellButton,
					pressed ? styles.cellPressed : null
				]}
			>
				<View style={styles.dayAnchor}>
					<View style={numberContainerStyle}>
						<Text style={numberStyle}>{date.getDate()}</Text>
					</View>
					<View style={styles.dotRow}>
						{visibleDots.map((item) => (
							<View
								key={item._id}
								style={[styles.dot, { backgroundColor: getTypeDotColor(item.type) }]}
							/>
						))}
						{overflowCount > 0 ? (
							<Text style={styles.overflow}>+{overflowCount}</Text>
						) : null}
					</View>
					{isSelected ? (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={`Create item on ${formatLongDay(date)}`}
							hitSlop={6}
							onPress={onCreate}
							style={({ pressed }) => [
								styles.createButton,
								pressed ? styles.createButtonPressed : null
							]}
						>
							<Feather name="plus" size={10} color={solenneColors.surface} />
						</Pressable>
					) : null}
				</View>
			</Pressable>
		</MonthSlot>
	);
};

const styles = StyleSheet.create({
	cellButton: {
		alignItems: "center",
		borderRadius: solenneRadii.md,
		height: "100%",
		justifyContent: "flex-start",
		paddingTop: 2,
		width: "100%"
	},
	cellPressed: {
		backgroundColor: solenneColors.surfaceHover
	},
	dayAnchor: {
		alignItems: "center",
		position: "relative",
		width: 34
	},
	createButton: {
		alignItems: "center",
		backgroundColor: solenneColors.sage,
		borderColor: solenneColors.surface,
		borderRadius: solenneRadii.full,
		borderWidth: 1,
		height: 18,
		justifyContent: "center",
		position: "absolute",
		right: -7,
		top: 20,
		width: 18
	},
	createButtonPressed: {
		backgroundColor: solenneColors.sageDark
	},
	dayNumberContainer: {
		alignItems: "center",
		borderRadius: solenneRadii.full,
		height: 34,
		justifyContent: "center",
		width: 34
	},
	dayNumberContainerToday: {
		borderColor: solenneColors.sage,
		borderWidth: 1.5
	},
	dayNumberContainerSelected: {
		backgroundColor: solenneColors.sage
	},
	dayNumber: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 16,
		lineHeight: 22
	},
	dayNumberMuted: {
		color: mixColor(solenneColors.espresso50, 0.5, solenneColors.cream)
	},
	dayNumberToday: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyBold
	},
	dayNumberSelected: {
		color: solenneColors.surface,
		fontFamily: fontFamilies.bodyBold
	},
	dotRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: 4,
		minHeight: 8
	},
	dot: {
		borderRadius: solenneRadii.full,
		height: 7,
		width: 7
	},
	overflow: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 10,
		marginLeft: 2
	}
});
