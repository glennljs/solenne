import type { Id } from "@convex/_generated/dataModel";
import clsx from "clsx";
import { Pressable, ScrollView, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import { kidFirstName, useKidTags } from "@/lib/kidTags";

export type KidFilterValue = "all" | Id<"kids">;

type KidFilterChipsProps = {
	value: KidFilterValue;
	onChange: (value: KidFilterValue) => void;
	accessibilityLabel: string;
};

// Horizontal All / per-kid filter row shown above the calendar and inbox
// lists in multi-kid households. Client-side filtering only (v1).
export const KidFilterChips = ({
	value,
	onChange,
	accessibilityLabel,
}: KidFilterChipsProps) => {
	const { kids, multiKid } = useKidTags();
	if (!multiKid) return null;

	return (
		<ScrollView
			horizontal
			showsHorizontalScrollIndicator={false}
			className="-mx-1"
			accessibilityLabel={accessibilityLabel}
		>
			<View className="flex-row gap-2 px-1">
				<Pressable
					accessibilityRole="button"
					accessibilityState={{ selected: value === "all" }}
					className={clsx(
						"rounded-full border px-3 py-[6px]",
						value === "all"
							? "bg-sage border-sage"
							: "bg-oat-light border-oat-light",
					)}
					onPress={() => onChange("all")}
				>
					<Text
						className={clsx(
							"font-body-medium text-[13px] leading-[18px]",
							value === "all" ? "text-surface" : "text-espresso-50",
						)}
					>
						All
					</Text>
				</Pressable>
				{kids.map((kid) => {
					const selected = value === kid._id;
					return (
						<Pressable
							key={kid._id}
							accessibilityRole="button"
							accessibilityState={{ selected }}
							className="items-center flex-row gap-[6px] rounded-full border px-3 py-[6px]"
							style={
								selected
									? {
											backgroundColor: mixColor(
												kid.colorHex,
												0.2,
												solenneColors.surface,
											),
											borderColor: mixColor(
												kid.colorHex,
												0.42,
												solenneColors.surface,
											),
										}
									: {
											backgroundColor: solenneColors.oatLight,
											borderColor: solenneColors.oatLight,
										}
							}
							onPress={() => onChange(kid._id)}
						>
							<View
								className="rounded-full h-[7px] w-[7px]"
								style={{ backgroundColor: kid.colorHex }}
							/>
							<Text
								className="font-body-medium text-[13px] leading-[18px]"
								style={{
									color: selected
										? mixColor(kid.colorHex, 0.74, "#000000")
										: solenneColors.espresso50,
								}}
							>
								{kidFirstName(kid.name)}
							</Text>
						</Pressable>
					);
				})}
			</View>
		</ScrollView>
	);
};
