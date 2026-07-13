import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import {
	type LayoutChangeEvent,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import { useKidTags } from "@/lib/kidTags";

import {
	formatCalendarItemTime,
	getCalendarDotColor,
	type MobileCalendarItem,
} from "./calendarUtils";

type AgendaRowProps = {
	item: MobileCalendarItem;
	date: Date;
	compact?: boolean;
	isFirst?: boolean;
	onOpenItem: (item: MobileCalendarItem) => void;
};

export const AgendaRow = ({ item, date, onOpenItem }: AgendaRowProps) => {
	const kidTags = useKidTags();
	const time = formatCalendarItemTime(item, date);
	const typeColor = getCalendarDotColor(item, kidTags);

	// The title takes priority, time is always shown, and the location is the
	// first thing to drop. Pure flexbox can't drop the location cleanly — it
	// shrinks the text to zero but leaves the fixed-width pin icon stranded — so
	// we measure the natural width of the full row (rendered invisibly) and only
	// show the location when title + time + location all fit on one line.
	const [availableWidth, setAvailableWidth] = useState<number | null>(null);
	const [neededWidth, setNeededWidth] = useState<number | null>(null);

	const locationFits =
		availableWidth !== null &&
		neededWidth !== null &&
		neededWidth <= availableWidth;

	const renderRow = (measuring: boolean) => {
		const showLocation = !!item.location && (measuring || locationFits);

		const onLayout = (event: LayoutChangeEvent) => {
			const { width } = event.nativeEvent.layout;
			if (measuring) {
				setNeededWidth(width);
			} else {
				setAvailableWidth(width);
			}
		};

		return (
			<View
				className="flex-row items-center gap-3"
				style={measuring ? { alignSelf: "flex-start" } : undefined}
				onLayout={onLayout}
			>
				<View
					className="flex-row items-center gap-2 min-w-0"
					style={measuring ? undefined : { flexGrow: 1, flexShrink: 1 }}
				>
					<View
						className="rounded-full shrink-0 h-[8px] w-[8px]"
						style={{ backgroundColor: typeColor }}
					/>
					<Text
						className="text-espresso font-body-bold text-[15px] leading-[20px]"
						numberOfLines={measuring ? undefined : 1}
						style={
							measuring
								? undefined
								: { flexGrow: 1, flexShrink: 1, minWidth: 0 }
						}
					>
						{item.title}
					</Text>
				</View>
				{time || showLocation ? (
					<View className="flex-row items-center shrink-0 gap-3">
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
						{showLocation ? (
							<View className="flex-row items-center shrink-0 gap-1">
								<Feather
									name="map-pin"
									size={12}
									color={solenneColors.espresso50}
								/>
								<Text
									className="text-espresso-50 font-body-medium text-[13px] leading-[17px]"
									numberOfLines={measuring ? undefined : 1}
								>
									{item.location}
								</Text>
							</View>
						) : null}
					</View>
				) : null}
			</View>
		);
	};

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
			{renderRow(false)}
			{item.location ? (
				<View
					pointerEvents="none"
					style={{
						position: "absolute",
						left: 0,
						top: 0,
						width: 9999,
						opacity: 0,
					}}
				>
					{renderRow(true)}
				</View>
			) : null}
		</Pressable>
	);
};
