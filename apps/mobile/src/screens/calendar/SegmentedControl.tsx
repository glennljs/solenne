import clsx from "clsx";
import { Pressable, Text, View } from "react-native";

import { solenneColors } from "@/design/tokens";

import type { ViewMode } from "./calendarUtils";

type SegmentedControlProps = {
	value: ViewMode;
	onChange: (next: ViewMode) => void;
};

export const SegmentedControl = ({
	value,
	onChange,
}: SegmentedControlProps) => (
	<View className="bg-oat-light rounded-lg flex-row p-[3px]">
		{(["month", "week", "day"] as const).map((option) => {
			const isActive = option === value;
			return (
				<Pressable
					key={option}
					accessibilityRole="button"
					accessibilityState={{ selected: isActive }}
					onPress={() => onChange(option)}
					className={clsx(
						"items-center rounded-md flex-1 justify-center py-2",
						isActive && "bg-surface",
					)}
					style={
						isActive
							? {
									shadowColor: solenneColors.espresso,
									shadowOffset: { width: 0, height: 1 },
									shadowOpacity: 0.05,
									shadowRadius: 2,
									elevation: 1,
								}
							: undefined
					}
				>
					<Text
						className={clsx(
							"text-espresso-50 font-body-medium text-[13px] leading-[18px]",
							isActive && "text-espresso",
						)}
					>
						{option === "month" ? "Month" : option === "week" ? "Week" : "Day"}
					</Text>
				</Pressable>
			);
		})}
	</View>
);
