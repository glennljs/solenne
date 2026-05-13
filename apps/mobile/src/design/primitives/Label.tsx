import type { ReactNode } from "react";
import { Text } from "react-native";

type LabelProps = {
	children: ReactNode;
};

export const Label = ({ children }: LabelProps) => (
	<Text className="font-body-medium text-[13px] text-espresso-75 tracking-[0.1px]">
		{children}
	</Text>
);
