import { StyleSheet, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";

import { AgendaRow } from "./AgendaRow";
import { CreateDayButton } from "./CreateDayButton";
import { EmptyDayState } from "./EmptyDayState";
import { formatLongDay, type MobileCalendarItem } from "./calendarUtils";

type DayAgendaProps = {
	date: Date;
	items: MobileCalendarItem[];
	onCreate: (date: Date) => void;
	onOpenItem: (item: MobileCalendarItem) => void;
};

export const DayAgenda = ({ date, items, onCreate, onOpenItem }: DayAgendaProps) => (
	<View style={styles.section}>
		<View style={styles.header}>
			<View style={styles.headerRow}>
				<View style={styles.headerText}>
					<Text style={styles.dayLabel}>{formatLongDay(date)}</Text>
					{items.length > 0 ? (
						<Text style={typography.meta}>
							{`${items.length} ${items.length === 1 ? "item" : "items"}`}
						</Text>
					) : null}
				</View>
				<CreateDayButton date={date} onCreate={onCreate} />
			</View>
			{items.length === 0 ? <EmptyDayState date={date} onCreate={onCreate} /> : null}
		</View>
		{items.length > 0 ? (
			<View style={styles.list}>
				{items.map((item, index) => (
					<View key={item._id}>
						<AgendaRow item={item} isFirst={index === 0} onOpenItem={onOpenItem} />
					</View>
				))}
			</View>
		) : null}
	</View>
);

const styles = StyleSheet.create({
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
	dayLabel: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 16,
		lineHeight: 22
	},
	list: {
		gap: solenneSpacing[2]
	}
});
