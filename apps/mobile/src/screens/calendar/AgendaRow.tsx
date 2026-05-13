import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

import {
	formatCalendarItemTime,
	getTypeDotColor,
	type MobileCalendarItem,
} from "./calendarUtils";

type AgendaRowProps = {
	item: MobileCalendarItem;
	compact?: boolean;
	isFirst?: boolean;
	onOpenItem: (item: MobileCalendarItem) => void;
};

export const AgendaRow = ({ item, onOpenItem }: AgendaRowProps) => {
	const time = formatCalendarItemTime(item);
	const typeColor = getTypeDotColor(item.type);

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={`Open ${item.title}`}
			onPress={() => onOpenItem(item)}
			className="bg-surface active:bg-surface-hover rounded-lg px-4 py-3"
			style={{
				borderWidth: StyleSheet.hairlineWidth,
				borderColor: mixColor(
					solenneColors.oat,
					0.84,
					solenneColors.espresso50,
				),
			}}
		>
			<View className="flex-row items-center gap-3 justify-between">
				<View className="flex-row items-center flex-1 gap-2 min-w-0">
					<View
						className="rounded-full shrink-0 h-[8px] w-[8px]"
						style={{ backgroundColor: typeColor }}
					/>
					<Text
						className="text-espresso flex-1 font-body-bold text-[15px] leading-[20px] min-w-0"
						numberOfLines={1}
					>
						{item.title}
					</Text>
				</View>
				{time || item.location ? (
					<View className="flex-row items-center shrink gap-3 min-w-0">
						{time ? (
							<View className="flex-row items-center shrink-0 gap-1">
								<Feather
									name="clock"
									size={12}
									color={solenneColors.espresso50}
								/>
								<Text className="text-espresso-50 font-body-medium text-[13px] leading-[17px]">
									{time}
								</Text>
							</View>
						) : null}
						{item.location ? (
							<View className="flex-row items-center shrink gap-1 min-w-0">
								<Feather
									name="map-pin"
									size={12}
									color={solenneColors.espresso50}
								/>
								<Text
									className="text-espresso-50 shrink font-body-medium text-[13px] leading-[17px]"
									numberOfLines={1}
								>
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
