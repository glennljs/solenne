import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";
import type { DemoItem } from "@/demo/demoData";

import {
	TODAY,
	addDays,
	isSameDay,
	formatDateKey,
	formatLongDay,
	formatShortWeekday,
	formatItemTime,
	typeDotColors
} from "./calendarUtils";

type DayAgendaProps = {
	date: Date;
	items: DemoItem[];
	onCreate: (date: Date) => void;
};

export const DayAgenda = ({ date, items, onCreate }: DayAgendaProps) => (
	<View style={agendaStyles.section}>
		<View style={agendaStyles.header}>
			<View style={agendaStyles.headerRow}>
				<View style={agendaStyles.headerText}>
					<Text style={agendaStyles.dayLabel}>{formatLongDay(date)}</Text>
					<Text style={typography.meta}>
						{items.length === 0
							? "Nothing scheduled"
							: `${items.length} ${items.length === 1 ? "item" : "items"}`}
					</Text>
				</View>
				<CreateDayButton date={date} onCreate={onCreate} />
			</View>
		</View>
		{items.length > 0 ? (
			<Card padding="none" style={agendaStyles.listCard}>
				{items.map((item, index) => (
					<View key={item._id}>
						{index > 0 ? <View style={agendaStyles.divider} /> : null}
						<AgendaRow item={item} />
					</View>
				))}
			</Card>
		) : (
			<EmptyDayState date={date} onCreate={onCreate} />
		)}
	</View>
);

type WeekAgendaProps = {
	weekStart: Date;
	itemsByDate: Map<string, DemoItem[]>;
	selectedDate: Date;
	onSelect: (date: Date) => void;
	onCreate: (date: Date) => void;
};

export const WeekAgenda = ({
	weekStart,
	itemsByDate,
	selectedDate,
	onSelect,
	onCreate
}: WeekAgendaProps) => {
	const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
	return (
		<View style={agendaStyles.section}>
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
							weekStyles.dayBlock,
							isSelected ? weekStyles.dayBlockSelected : null,
							pressed ? weekStyles.dayBlockPressed : null
						]}
					>
						<View style={weekStyles.dayHeader}>
							<View
								style={[
									weekStyles.dateBadge,
									isToday ? weekStyles.dateBadgeToday : null
								]}
							>
								<Text
									style={[
										weekStyles.weekdayText,
										isToday ? weekStyles.weekdayTextToday : null
									]}
								>
									{formatShortWeekday(date)}
								</Text>
								<Text
									style={[
										weekStyles.dateText,
										isToday ? weekStyles.dateTextToday : null
									]}
								>
									{date.getDate()}
								</Text>
							</View>
							<View style={weekStyles.daySummary}>
								{items.length === 0 ? (
									<Pressable
										accessibilityRole="button"
										accessibilityLabel={`Create item on ${formatLongDay(date)}`}
										onPress={() => onCreate(date)}
										style={({ pressed }) => [
											weekStyles.createEmptyButton,
											pressed ? weekStyles.createEmptyButtonPressed : null
										]}
									>
										<Feather name="plus" size={13} color={solenneColors.sageDark} />
										<Text style={weekStyles.daySummaryEmpty}>Create item</Text>
									</Pressable>
								) : (
									items.map((item) => (
										<AgendaRow key={item._id} item={item} compact />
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

type CreateDayHandlerProps = {
	date: Date;
	onCreate: (date: Date) => void;
};

const CreateDayButton = ({ date, onCreate }: CreateDayHandlerProps) => (
	<Pressable
		accessibilityRole="button"
		accessibilityLabel={`Create item on ${formatLongDay(date)}`}
		onPress={() => onCreate(date)}
		style={({ pressed }) => [
			agendaStyles.createButton,
			pressed ? agendaStyles.createButtonPressed : null
		]}
	>
		<Feather name="plus" size={14} color={solenneColors.surface} />
	</Pressable>
);

const EmptyDayState = ({ date, onCreate }: CreateDayHandlerProps) => (
	<Pressable
		accessibilityRole="button"
		accessibilityLabel={`Create item on ${formatLongDay(date)}`}
		onPress={() => onCreate(date)}
		style={({ pressed }) => [
			agendaStyles.empty,
			pressed ? agendaStyles.emptyPressed : null
		]}
	>
		<Feather name="sun" size={16} color={solenneColors.espresso50} />
		<Text style={agendaStyles.emptyText}>Nothing scheduled. Tap to plan something.</Text>
	</Pressable>
);

type AgendaRowProps = {
	item: DemoItem;
	compact?: boolean;
};

const AgendaRow = ({ item, compact = false }: AgendaRowProps) => {
	const time = formatItemTime(item);
	return (
		<View style={[agendaStyles.row, compact ? agendaStyles.rowCompact : null]}>
			<View style={[agendaStyles.typeBar, { backgroundColor: typeDotColors[item.type] }]} />
			<View style={agendaStyles.rowBody}>
				<Text style={agendaStyles.rowTitle} numberOfLines={1}>
					{item.title}
				</Text>
				<View style={agendaStyles.rowMetaLine}>
					{time ? <Text style={agendaStyles.rowMeta}>{time}</Text> : null}
					{time && item.location ? <Text style={agendaStyles.rowMetaDot}>·</Text> : null}
					{item.location ? (
						<Text style={agendaStyles.rowMeta} numberOfLines={1}>
							{item.location}
						</Text>
					) : null}
				</View>
			</View>
		</View>
	);
};

const agendaStyles = StyleSheet.create({
	section: {
		gap: solenneSpacing[3]
	},
	header: {
		gap: 2,
		paddingHorizontal: solenneSpacing[1]
	},
	headerRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2],
		justifyContent: "space-between"
	},
	headerText: {
		flex: 1,
		gap: 2
	},
	createButton: {
		alignItems: "center",
		backgroundColor: solenneColors.sage,
		borderRadius: solenneRadii.full,
		height: 32,
		justifyContent: "center",
		width: 32
	},
	createButtonPressed: {
		backgroundColor: solenneColors.sageDark
	},
	dayLabel: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 16,
		lineHeight: 22
	},
	listCard: {
		overflow: "hidden"
	},
	divider: {
		backgroundColor: solenneColors.oat,
		height: StyleSheet.hairlineWidth,
		marginLeft: solenneSpacing[3] + 4
	},
	row: {
		flexDirection: "row",
		gap: solenneSpacing[3],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[3]
	},
	rowCompact: {
		paddingVertical: solenneSpacing[2]
	},
	typeBar: {
		alignSelf: "stretch",
		borderRadius: solenneRadii.full,
		width: 3
	},
	rowBody: {
		flex: 1,
		gap: 2
	},
	rowTitle: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 14,
		lineHeight: 20
	},
	rowMetaLine: {
		alignItems: "center",
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 4
	},
	rowMeta: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	},
	rowMetaDot: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12
	},
	empty: {
		alignItems: "center",
		borderColor: mixColor(solenneColors.stone, 0.5),
		borderRadius: solenneRadii.lg,
		borderStyle: "dashed",
		borderWidth: 1,
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[4]
	},
	emptyPressed: {
		backgroundColor: solenneColors.surfaceHover
	},
	emptyText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	}
});

const weekStyles = StyleSheet.create({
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
