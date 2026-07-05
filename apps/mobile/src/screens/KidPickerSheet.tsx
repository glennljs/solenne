import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import clsx from "clsx";
import { forwardRef } from "react";
import { Pressable, Text, View } from "react-native";

import { Sheet } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { solenneColors } from "@/design/tokens";
import { useKidTags } from "@/lib/kidTags";

type KidPickerSheetProps = {
	selectedKidId: Id<"kids"> | null;
	onSelect: (kidId: Id<"kids"> | null) => void;
	onDismiss?: () => void;
};

// Bottom-sheet kid picker: "No kid" plus one row per active kid. Selection is
// immediate (single tap), matching the correct-before-approve loop the inbox
// chip is for.
export const KidPickerSheet = forwardRef<SheetRef, KidPickerSheetProps>(
	function KidPickerSheet({ selectedKidId, onSelect, onDismiss }, ref) {
		const { kids } = useKidTags();
		const options: Array<{
			kidId: Id<"kids"> | null;
			label: string;
			colorHex?: string;
		}> = [
			{ kidId: null, label: "No kid" },
			...kids.map((kid) => ({
				kidId: kid._id,
				label: kid.name,
				colorHex: kid.colorHex,
			})),
		];

		return (
			<Sheet
				ref={ref}
				title="Who is this for?"
				enableDynamicSizing
				onDismiss={onDismiss}
			>
				<View className="gap-1 pb-2">
					{options.map((option) => {
						const selected = option.kidId === selectedKidId;
						return (
							<Pressable
								key={option.kidId ?? "none"}
								accessibilityRole="button"
								accessibilityState={{ selected }}
								className={clsx(
									"items-center flex-row gap-3 rounded-lg px-3 py-3",
									selected ? "bg-sage-light" : "active:bg-surface-hover",
								)}
								onPress={() => onSelect(option.kidId)}
							>
								<View
									className="rounded-full h-[10px] w-[10px]"
									style={{
										backgroundColor: option.colorHex ?? solenneColors.stone,
									}}
								/>
								<Text
									className={clsx(
										"flex-1 font-body-medium text-[15px] leading-[20px]",
										selected ? "text-sage-dark" : "text-espresso",
									)}
								>
									{option.label}
								</Text>
								{selected ? (
									<Feather
										name="check"
										size={16}
										color={solenneColors.sageDark}
									/>
								) : null}
							</Pressable>
						);
					})}
				</View>
			</Sheet>
		);
	},
);
