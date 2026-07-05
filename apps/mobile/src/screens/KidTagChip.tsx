import { Pressable, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import { type KidTag, kidFirstName } from "@/lib/kidTags";

type KidTagChipProps = {
	kid: KidTag;
	onPress?: () => void;
};

export const KidTagChip = ({ kid, onPress }: KidTagChipProps) => {
	const body = (
		<>
			<View
				className="rounded-full h-[7px] w-[7px]"
				style={{ backgroundColor: kid.colorHex }}
			/>
			<Text
				className="font-body-medium text-[11px] leading-[14px]"
				style={{ color: mixColor(kid.colorHex, 0.78, "#000000") }}
				numberOfLines={1}
			>
				{kidFirstName(kid.name)}
			</Text>
		</>
	);
	const chipStyle = {
		backgroundColor: mixColor(kid.colorHex, 0.16, solenneColors.surface),
	};

	if (onPress) {
		return (
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={`Kid tag: ${kid.name}. Tap to change.`}
				hitSlop={6}
				onPress={onPress}
				className="items-center flex-row gap-1 rounded-full px-2 py-[2px]"
				style={chipStyle}
			>
				{body}
			</Pressable>
		);
	}

	return (
		<View
			accessibilityLabel={`Kid tag: ${kid.name}`}
			className="items-center flex-row gap-1 rounded-full px-2 py-[2px]"
			style={chipStyle}
		>
			{body}
		</View>
	);
};
