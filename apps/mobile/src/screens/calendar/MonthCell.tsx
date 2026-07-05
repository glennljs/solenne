import { Feather } from "@expo/vector-icons";
import clsx from "clsx";
import { Pressable, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import { useKidTags } from "@/lib/kidTags";

import {
	formatLongDay,
	getCalendarDotColor,
	MAX_DOTS_PER_DAY,
	type MobileCalendarItem,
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
	onCreate,
}: MonthCellProps) => {
	const kidTags = useKidTags();
	const visibleDots = items.slice(0, MAX_DOTS_PER_DAY);
	const overflowCount = items.length - visibleDots.length;

	return (
		<MonthSlot>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={formatLongDay(date)}
				accessibilityState={{ selected: isSelected }}
				onLongPress={onCreate}
				onPress={onSelect}
				className="items-center rounded-md h-full justify-start pt-[2px] w-full active:bg-surface-hover"
			>
				<View className="items-center relative w-[34px]">
					<View
						className={clsx(
							"items-center rounded-full h-[34px] justify-center w-[34px]",
							isSelected && "bg-sage",
						)}
						style={
							isToday && !isSelected
								? { borderColor: solenneColors.sage, borderWidth: 1.5 }
								: undefined
						}
					>
						<Text
							className={clsx(
								"font-body-medium text-[16px] leading-[22px]",
								isToday && !isSelected && "text-sage-dark font-body-bold",
								isSelected && "text-surface font-body-bold",
							)}
							style={
								!isCurrentMonth
									? {
											color: mixColor(
												solenneColors.espresso50,
												0.5,
												solenneColors.cream,
											),
										}
									: undefined
							}
						>
							{date.getDate()}
						</Text>
					</View>
					<View className="items-center flex-row gap-1 min-h-[8px]">
						{visibleDots.map((item) => (
							<View
								key={item._id}
								className="rounded-full h-[7px] w-[7px]"
								style={{ backgroundColor: getCalendarDotColor(item, kidTags) }}
							/>
						))}
						{overflowCount > 0 ? (
							<Text className="text-espresso-50 font-body-medium text-[10px] ml-[2px]">
								+{overflowCount}
							</Text>
						) : null}
					</View>
					{isSelected ? (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={`Create item on ${formatLongDay(date)}`}
							hitSlop={6}
							onPress={onCreate}
							className="items-center bg-sage border-surface border rounded-full h-[18px] justify-center absolute right-[-7px] top-[20px] w-[18px] active:bg-sage-dark"
						>
							<Feather name="plus" size={10} color={solenneColors.surface} />
						</Pressable>
					) : null}
				</View>
			</Pressable>
		</MonthSlot>
	);
};
