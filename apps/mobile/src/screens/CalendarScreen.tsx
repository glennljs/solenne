import { Feather } from "@expo/vector-icons";
import { useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card, type TypeBadgeItemType } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";
import { demoHousehold, demoItems, type DemoItem } from "@/demo/demoData";

type FeatherIconName = ComponentProps<typeof Feather>["name"];
type ViewMode = "month" | "week" | "day";

const TODAY = new Date("2026-05-01T09:00:00+08:00");
const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_DOTS_PER_DAY = 3;
const MONTH_COLUMN_COUNT = 7;
const MONTH_ROW_HEIGHT = 48;
const MONTH_GRID_HORIZONTAL_INSET = solenneSpacing[2];

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const addDays = (date: Date, days: number) => {
	const next = new Date(date);
	next.setDate(next.getDate() + days);
	return next;
};

const isSameDay = (a: Date, b: Date) =>
	a.getFullYear() === b.getFullYear() &&
	a.getMonth() === b.getMonth() &&
	a.getDate() === b.getDate();

const isSameMonth = (a: Date, b: Date) =>
	a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

const formatDateKey = (date: Date) => {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
};

const startOfWeekMonday = (date: Date) => {
	const offset = (date.getDay() + 6) % 7;
	return startOfDay(addDays(date, -offset));
};

const buildMonthGrid = (anchor: Date) => {
	const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
	const start = startOfWeekMonday(firstOfMonth);
	return Array.from({ length: 42 }, (_, index) => addDays(start, index));
};

const itemDate = (item: DemoItem) => item.primaryDateAt ?? item.startAt ?? item.dueAt;

const groupItemsByDate = (items: DemoItem[]) => {
	const map = new Map<string, DemoItem[]>();
	for (const item of items) {
		const timestamp = itemDate(item);
		if (timestamp === undefined) continue;
		const key = formatDateKey(new Date(timestamp));
		const bucket = map.get(key) ?? [];
		bucket.push(item);
		map.set(key, bucket);
	}
	for (const bucket of map.values()) {
		bucket.sort((a, b) => (itemDate(a) ?? 0) - (itemDate(b) ?? 0));
	}
	return map;
};

const formatMonthYear = (date: Date) =>
	date.toLocaleDateString("en-US", { month: "long", year: "numeric" });

const formatWeekRange = (weekStart: Date) => {
	const weekEnd = addDays(weekStart, 6);
	if (isSameMonth(weekStart, weekEnd)) {
		return `${weekStart.toLocaleDateString("en-US", { month: "short" })} ${weekStart.getDate()} – ${weekEnd.getDate()}`;
	}
	return `${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
};

const formatLongDay = (date: Date) =>
	date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

const formatShortWeekday = (date: Date) =>
	date.toLocaleDateString("en-US", { weekday: "short" });

const formatTime = (timestamp: number) =>
	new Date(timestamp).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

const formatItemTime = (item: DemoItem) => {
	if (item.allDay) return "All day";
	if (item.startAt !== undefined && item.endAt !== undefined && item.endAt !== item.startAt) {
		return `${formatTime(item.startAt)} – ${formatTime(item.endAt)}`;
	}
	const stamp = itemDate(item);
	return stamp !== undefined ? formatTime(stamp) : null;
};

const typeDotColors: Record<TypeBadgeItemType, string> = {
	task: solenneColors.typeTask,
	event: solenneColors.typeEvent,
	deadline: solenneColors.typeDeadline,
	payment: solenneColors.typePayment,
	form: solenneColors.typeForm,
	pickup: solenneColors.typePickup,
	bring: solenneColors.typeBring,
	fyi: solenneColors.typeFyi,
	other: solenneColors.stone
};

export const CalendarScreen = () => {
	const [view, setView] = useState<ViewMode>("month");
	const [selectedDate, setSelectedDate] = useState<Date>(() => startOfDay(TODAY));
	const itemsByDate = useMemo(() => groupItemsByDate(demoItems), []);

	const monthAnchor = useMemo(
		() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
		[selectedDate]
	);
	const weekStart = useMemo(() => startOfWeekMonday(selectedDate), [selectedDate]);

	const rangeLabel =
		view === "month"
			? formatMonthYear(monthAnchor)
			: view === "week"
				? formatWeekRange(weekStart)
				: formatLongDay(selectedDate);

	const handlePrevious = () => {
		if (view === "month") {
			setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1));
			return;
		}
		setSelectedDate(addDays(selectedDate, view === "week" ? -7 : -1));
	};

	const handleNext = () => {
		if (view === "month") {
			setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1));
			return;
		}
		setSelectedDate(addDays(selectedDate, view === "week" ? 7 : 1));
	};

	const isOnToday = isSameDay(selectedDate, TODAY);

	return (
		<View style={styles.screen}>
			<View style={styles.header}>
				<Text style={typography.eyebrow}>{demoHousehold.timezone}</Text>
				<View style={styles.headerRow}>
					<Text style={styles.rangeTitle}>{rangeLabel}</Text>
					<View style={styles.headerActions}>
						{!isOnToday ? (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="Jump to today"
								style={styles.todayChip}
								onPress={() => setSelectedDate(startOfDay(TODAY))}
							>
								<Text style={styles.todayChipText}>Today</Text>
							</Pressable>
						) : null}
						<NavButton icon="chevron-left" onPress={handlePrevious} label="Previous" />
						<NavButton icon="chevron-right" onPress={handleNext} label="Next" />
					</View>
				</View>
			</View>

			<SegmentedControl value={view} onChange={setView} />

			{view === "month" ? (
				<MonthGrid
					anchor={monthAnchor}
					selectedDate={selectedDate}
					itemsByDate={itemsByDate}
					onSelect={setSelectedDate}
				/>
			) : null}

			{view === "week" ? (
				<WeekAgenda
					weekStart={weekStart}
					itemsByDate={itemsByDate}
					selectedDate={selectedDate}
					onSelect={setSelectedDate}
				/>
			) : (
				<DayAgenda date={selectedDate} items={itemsByDate.get(formatDateKey(selectedDate)) ?? []} />
			)}
		</View>
	);
};

type NavButtonProps = {
	icon: FeatherIconName;
	label: string;
	onPress: () => void;
};

const NavButton = ({ icon, label, onPress }: NavButtonProps) => (
	<Pressable
		accessibilityRole="button"
		accessibilityLabel={label}
		hitSlop={8}
		onPress={onPress}
		style={({ pressed }) => [styles.navButton, pressed ? styles.navButtonPressed : null]}
	>
		<Feather name={icon} size={18} color={solenneColors.espresso} />
	</Pressable>
);

type SegmentedControlProps = {
	value: ViewMode;
	onChange: (next: ViewMode) => void;
};

const SegmentedControl = ({ value, onChange }: SegmentedControlProps) => (
	<View style={segmentStyles.track}>
		{(["month", "week", "day"] as const).map((option) => {
			const isActive = option === value;
			return (
				<Pressable
					key={option}
					accessibilityRole="button"
					accessibilityState={{ selected: isActive }}
					onPress={() => onChange(option)}
					style={[segmentStyles.segment, isActive ? segmentStyles.segmentActive : null]}
				>
					<Text
						style={[segmentStyles.label, isActive ? segmentStyles.labelActive : null]}
					>
						{option === "month" ? "Month" : option === "week" ? "Week" : "Day"}
					</Text>
				</Pressable>
			);
		})}
	</View>
);

type MonthGridProps = {
	anchor: Date;
	selectedDate: Date;
	itemsByDate: Map<string, DemoItem[]>;
	onSelect: (date: Date) => void;
};

const MonthGrid = ({ anchor, selectedDate, itemsByDate, onSelect }: MonthGridProps) => {
	const cells = useMemo(() => buildMonthGrid(anchor), [anchor]);
	const weeks = useMemo(
		() =>
			Array.from({ length: cells.length / MONTH_COLUMN_COUNT }, (_, index) =>
				cells.slice(index * MONTH_COLUMN_COUNT, index * MONTH_COLUMN_COUNT + MONTH_COLUMN_COUNT)
			),
		[cells]
	);

	return (
		<View style={monthStyles.container}>
			<View style={monthStyles.grid}>
				<View style={monthStyles.gridInner}>
					<View style={monthStyles.weekdayRow}>
						{WEEKDAY_LABELS.map((label) => (
							<MonthSlot key={label}>
								<Text style={monthStyles.weekdayLabel}>{label}</Text>
							</MonthSlot>
						))}
					</View>
					<View style={monthStyles.weekRows}>
						{weeks.map((week) => (
							<View key={week[0].toISOString()} style={monthStyles.weekRow}>
								{week.map((date) => (
									<MonthCell
										key={date.toISOString()}
										date={date}
										isCurrentMonth={isSameMonth(date, anchor)}
										isToday={isSameDay(date, TODAY)}
										isSelected={isSameDay(date, selectedDate)}
										items={itemsByDate.get(formatDateKey(date)) ?? []}
										onPress={() => onSelect(date)}
									/>
								))}
							</View>
						))}
					</View>
				</View>
			</View>
		</View>
	);
};

type MonthSlotProps = {
	children: ReactNode;
};

const MonthSlot = ({ children }: MonthSlotProps) => (
	<View style={monthStyles.slot}>{children}</View>
);

type MonthCellProps = {
	date: Date;
	isCurrentMonth: boolean;
	isToday: boolean;
	isSelected: boolean;
	items: DemoItem[];
	onPress: () => void;
};

const MonthCell = ({
	date,
	isCurrentMonth,
	isToday,
	isSelected,
	items,
	onPress
}: MonthCellProps) => {
	const visibleDots = items.slice(0, MAX_DOTS_PER_DAY);
	const overflowCount = items.length - visibleDots.length;

	const numberStyle = [
		monthStyles.dayNumber,
		!isCurrentMonth ? monthStyles.dayNumberMuted : null,
		isToday && !isSelected ? monthStyles.dayNumberToday : null,
		isSelected ? monthStyles.dayNumberSelected : null
	];

	const numberContainerStyle = [
		monthStyles.dayNumberContainer,
		isToday && !isSelected ? monthStyles.dayNumberContainerToday : null,
		isSelected ? monthStyles.dayNumberContainerSelected : null
	];

	return (
		<MonthSlot>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={formatLongDay(date)}
				accessibilityState={{ selected: isSelected }}
				onPress={onPress}
				style={({ pressed }) => [monthStyles.cellButton, pressed ? monthStyles.cellPressed : null]}
			>
				<View style={monthStyles.dayAnchor}>
					<View style={numberContainerStyle}>
						<Text style={numberStyle}>{date.getDate()}</Text>
					</View>
					<View style={monthStyles.dotRow}>
						{visibleDots.map((item) => (
							<View
								key={item._id}
								style={[monthStyles.dot, { backgroundColor: typeDotColors[item.type] }]}
							/>
						))}
						{overflowCount > 0 ? (
							<Text style={monthStyles.overflow}>+{overflowCount}</Text>
						) : null}
					</View>
				</View>
			</Pressable>
		</MonthSlot>
	);
};

type DayAgendaProps = {
	date: Date;
	items: DemoItem[];
};

const DayAgenda = ({ date, items }: DayAgendaProps) => (
	<View style={agendaStyles.section}>
		<View style={agendaStyles.header}>
			<Text style={agendaStyles.dayLabel}>{formatLongDay(date)}</Text>
			<Text style={typography.meta}>
				{items.length === 0
					? "Nothing scheduled"
					: `${items.length} ${items.length === 1 ? "item" : "items"}`}
			</Text>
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
			<EmptyDayState />
		)}
	</View>
);

type WeekAgendaProps = {
	weekStart: Date;
	itemsByDate: Map<string, DemoItem[]>;
	selectedDate: Date;
	onSelect: (date: Date) => void;
};

const WeekAgenda = ({ weekStart, itemsByDate, selectedDate, onSelect }: WeekAgendaProps) => {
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
									<Text style={weekStyles.daySummaryEmpty}>Nothing scheduled</Text>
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

const EmptyDayState = () => (
	<View style={agendaStyles.empty}>
		<Feather name="sun" size={16} color={solenneColors.espresso50} />
		<Text style={agendaStyles.emptyText}>Nothing scheduled. Tap to plan something.</Text>
	</View>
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

const styles = StyleSheet.create({
	screen: {
		gap: solenneSpacing[5],
		width: "100%"
	},
	header: {
		gap: solenneSpacing[2]
	},
	headerRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2],
		justifyContent: "space-between"
	},
	rangeTitle: {
		color: solenneColors.espresso,
		flexShrink: 1,
		fontFamily: fontFamilies.displayBold,
		fontSize: 26,
		letterSpacing: -0.3,
		lineHeight: 32
	},
	headerActions: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2]
	},
	todayChip: {
		backgroundColor: mixColor(solenneColors.sage, 0.12),
		borderRadius: 999,
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: 6
	},
	todayChipText: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12,
		lineHeight: 16
	},
	navButton: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: 999,
		borderWidth: 1,
		height: 36,
		justifyContent: "center",
		width: 36
	},
	navButtonPressed: {
		backgroundColor: solenneColors.surfaceHover
	}
});

const segmentStyles = StyleSheet.create({
	track: {
		backgroundColor: solenneColors.oatLight,
		borderRadius: solenneRadii.lg,
		flexDirection: "row",
		padding: 3
	},
	segment: {
		alignItems: "center",
		borderRadius: solenneRadii.md,
		flex: 1,
		justifyContent: "center",
		paddingVertical: solenneSpacing[2]
	},
	segmentActive: {
		backgroundColor: solenneColors.surface,
		shadowColor: "#1e1b15",
		shadowOffset: { width: 0, height: 1 },
		shadowOpacity: 0.05,
		shadowRadius: 2,
		elevation: 1
	},
	label: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 13,
		lineHeight: 18
	},
	labelActive: {
		color: solenneColors.espresso
	}
});

const monthStyles = StyleSheet.create({
	container: {
		alignSelf: "stretch",
		width: "100%"
	},
	weekdayRow: {
		flexDirection: "row",
		width: "100%"
	},
	slot: {
		alignItems: "center",
		flex: 1,
		minWidth: 0
	},
	weekdayLabel: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 10,
		letterSpacing: 0.8,
		lineHeight: 14,
		textAlign: "center",
		textTransform: "uppercase"
	},
	grid: {
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: StyleSheet.hairlineWidth,
		overflow: "hidden",
		width: "100%"
	},
	gridInner: {
		gap: solenneSpacing[3],
		paddingHorizontal: MONTH_GRID_HORIZONTAL_INSET,
		paddingVertical: solenneSpacing[2]
	},
	weekRows: {
		width: "100%"
	},
	weekRow: {
		alignItems: "stretch",
		flexDirection: "row",
		height: MONTH_ROW_HEIGHT,
		width: "100%"
	},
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
		width: 34
	},
	dayNumberContainer: {
		alignItems: "center",
		borderRadius: 999,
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
		borderRadius: 999,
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

const agendaStyles = StyleSheet.create({
	section: {
		gap: solenneSpacing[3]
	},
	header: {
		gap: 2,
		paddingHorizontal: solenneSpacing[1]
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
		borderRadius: 999,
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
	}
});
