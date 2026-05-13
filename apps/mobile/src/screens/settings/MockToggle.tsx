import clsx from "clsx";
import { Pressable, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

type MockToggleProps = {
	value: boolean;
	onChange: (value: boolean) => void;
	disabled?: boolean;
};

export const MockToggle = ({ value, onChange, disabled }: MockToggleProps) => (
	<Pressable
		accessibilityRole="switch"
		accessibilityState={{ checked: value, disabled: !!disabled }}
		disabled={disabled}
		onPress={() => onChange(!value)}
		style={
			value
				? undefined
				: { backgroundColor: mixColor(solenneColors.stone, 0.4) }
		}
		className={clsx(
			"rounded-full h-[30px] justify-center px-[2px] w-[50px]",
			value && "bg-sage",
			disabled && "opacity-50",
		)}
	>
		<View
			style={{
				shadowColor: solenneColors.espresso,
				shadowOffset: { width: 0, height: 1 },
				shadowOpacity: 0.12,
				shadowRadius: 2,
			}}
			className={clsx(
				"bg-surface rounded-full h-[26px] w-[26px]",
				value ? "self-end" : "self-start",
			)}
		/>
	</Pressable>
);
