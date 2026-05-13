import type { ReactNode } from "react";
import { View } from "react-native";

type MonthSlotProps = {
	children: ReactNode;
};

export const MonthSlot = ({ children }: MonthSlotProps) => (
	<View className="items-center flex-1 min-w-0">{children}</View>
);
