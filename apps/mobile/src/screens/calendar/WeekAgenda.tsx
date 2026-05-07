import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

import { AgendaRow } from "./AgendaRow";
import {
	TODAY,
	addDays,
	formatDateKey,
	formatLongDay,
	formatShortWeekday,
	isSameDay,
	type MobileCalendarItem,
	type MobileCalendarItemsByDate
} from "./calendarUtils";

type WeekAgendaProps = {
	weekStart: Date;
	itemsByDate: MobileCalendarItemsByDate;
	selectedDate: Date;
	onSelect: (date: Date) => void;
	onCreate: (date: Date) => void;
	onOpenItem: (item: MobileCalendarItem) => void;
};

export const WeekAgenda = ({
	weekStart,
	itemsByDate,
	selectedDate,
	onSelect,
	onCreate,
	onOpenItem
}: WeekAgendaProps) => {
	const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

	return (
		<View style={styles.section}>
			{days.map((date) => {
				const items = itemsByDate.get(formatDateKey(date)) ?? [];
				const isToday = isSameDay(date, TODAY);
				const isSelected = isSameDay(date, selectedDate);

				return (
					<Pressable
						key={date.toISOString()}
						onPress={() => onSelect(date)}
						accessibilityRole="button"
						accessibilityLabel={formatLongDay(date)}
						style={({ pressed }) => [
							styles.dayBlock,
							isSelected ? styles.dayBlockSelected : null,
							pressed ? styles.dayBlockPressed : null
						]}
					>
						<View style={styles.dayHeader}>
							<View style={[styles.dateBadge, isToday ? styles.dateBadgeToday : null]}>
								<Text
									style={[
										styles.weekdayText,
										isToday ? styles.weekdayTextToday : null
									]}
								>
									{formatShortWeekday(date)}
								</Text>
								<Text style={[styles.dateText, isToday ? styles.dateTextToday : null]}>
									{date.getDate()}
								</Text>
							</View>
							<View style={styles.daySummary}>
								{items.length === 0 ? (
									<Pressable
										accessibilityRole="button"
										accessibilityLabel={`Create item on ${formatLongDay(date)}`}
										onPress={() => onCreate(date)}
										style={({ pressed }) => [
											styles.createEmptyButton,
											pressed ? styles.createEmptyButtonPressed : null
										]}
									>
										<Feather name="plus" size={13} color={solenneColors.sageDark} />
										<Text style={styles.daySummaryEmpty}>Create item</Text>
									</Pressable>
								) : (
									items.map((item) => (
										<AgendaRow
											key={item._id}
											item={item}
											compact
											onOpenItem={onOpenItem}
										/>
									))
								)}
							</View>
						</View>
					</Pressable>
				);
			})}
		</View>
	);
};

const styles = StyleSheet.create({
	section: {
		gap: solenneSpacing[3]
	},
	dayBlock: {
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		marginBottom: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	dayBlockSelected: {
		backgroundColor: mixColor(solenneColors.sage, 0.06),
		borderColor: mixColor(solenneColors.sage, 0.32)
	},
	dayBlockPressed: {
		backgroundColor: solenneColors.surfaceHover
	},
	dayHeader: {
		flexDirection: "row",
		gap: solenneSpacing[3]
	},
	dateBadge: {
		alignItems: "center",
		borderRadius: solenneRadii.md,
		gap: 2,
		minWidth: 44,
		paddingVertical: solenneSpacing[1]
	},
	dateBadgeToday: {
		backgroundColor: solenneColors.sage
	},
	weekdayText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 10,
		letterSpacing: 0.6,
		textTransform: "uppercase"
	},
	weekdayTextToday: {
		color: solenneColors.surface
	},
	dateText: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 18,
		lineHeight: 22
	},
	dateTextToday: {
		color: solenneColors.surface
	},
	daySummary: {
		flex: 1,
		gap: solenneSpacing[1],
		justifyContent: "center"
	},
	daySummaryEmpty: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	},
	createEmptyButton: {
		alignItems: "center",
		alignSelf: "flex-start",
		borderRadius: solenneRadii.full,
		flexDirection: "row",
		gap: solenneSpacing[1],
		paddingHorizontal: solenneSpacing[2],
		paddingVertical: 4
	},
	createEmptyButtonPressed: {
		backgroundColor: solenneColors.surfaceHover
	}
});
