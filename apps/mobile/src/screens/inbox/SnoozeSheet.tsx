import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Pressable, Text } from "react-native";

import { Sheet } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { solenneColors } from "@/design/tokens";

type SnoozePreset = "tomorrow" | "nextWeek";

type SnoozeSheetProps = {
	targetItemId: Id<"items"> | null;
	onSnooze: (itemId: Id<"items">, preset: SnoozePreset) => void;
	onClose: () => void;
};

const SNOOZE_OPTIONS: { preset: SnoozePreset; label: string }[] = [
	{ preset: "tomorrow", label: "Tomorrow" },
	{ preset: "nextWeek", label: "Next week" },
];

export const SnoozeSheet = ({
	targetItemId,
	onSnooze,
	onClose,
}: SnoozeSheetProps) => {
	const sheetRef = useRef<SheetRef>(null);

	useEffect(() => {
		if (targetItemId) {
			sheetRef.current?.present();
		} else {
			sheetRef.current?.dismiss();
		}
	}, [targetItemId]);

	return (
		<Sheet
			ref={sheetRef}
			enableDynamicSizing
			title="Snooze"
			onDismiss={onClose}
		>
			{SNOOZE_OPTIONS.map(({ preset, label }) => (
				<Pressable
					key={preset}
					accessibilityRole="button"
					accessibilityLabel={`Snooze to ${label.toLowerCase()}`}
					className="bg-surface border-oat flex-row items-center gap-3 rounded-xl border px-4 py-3"
					onPress={() => {
						if (!targetItemId) return;
						onSnooze(targetItemId, preset);
						sheetRef.current?.dismiss();
					}}
				>
					<Feather name="clock" size={16} color={solenneColors.sageDark} />
					<Text className="text-espresso font-body-medium text-[15px] leading-[20px]">
						{label}
					</Text>
				</Pressable>
			))}
		</Sheet>
	);
};
