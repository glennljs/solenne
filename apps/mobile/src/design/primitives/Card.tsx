import clsx from "clsx";
import type { ReactNode } from "react";
import {
	type StyleProp,
	View,
	type ViewProps,
	type ViewStyle,
} from "react-native";

import { solenneShadows } from "@/design/tokens";

type CardProps = ViewProps & {
	children: ReactNode;
	padding?: "none" | "sm" | "md" | "lg";
	style?: StyleProp<ViewStyle>;
};

const cardPaddingClasses: Record<"none" | "sm" | "md" | "lg", string> = {
	none: "p-0",
	sm: "p-3",
	md: "p-4",
	lg: "p-5",
};

export const Card = ({
	children,
	className,
	padding = "md",
	style,
	...viewProps
}: CardProps) => (
	<View
		{...viewProps}
		className={clsx(
			"bg-surface border-oat rounded-xl border",
			cardPaddingClasses[padding],
			className,
		)}
		style={[{ ...solenneShadows.sm }, style]}
	>
		{children}
	</View>
);
