import { Children, Fragment, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

type SettingsGroupProps = {
	title?: string;
	footer?: string;
	children: ReactNode;
};

export const SettingsGroup = ({
	title,
	footer,
	children,
}: SettingsGroupProps) => {
	const items = Children.toArray(children).filter(Boolean);
	return (
		<View className="gap-2">
			{title ? (
				<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[1.1px] px-3">
					{title.toUpperCase()}
				</Text>
			) : null}
			<View className="bg-surface border-oat border rounded-xl overflow-hidden">
				{items.map((child, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: wraps an ordered Children.toArray list only to insert static dividers
					<Fragment key={index}>
						{index > 0 ? (
							<View
								className="bg-oat ml-[52px]"
								style={{ height: StyleSheet.hairlineWidth }}
							/>
						) : null}
						{child}
					</Fragment>
				))}
			</View>
			{footer ? (
				<Text className="text-espresso-50 font-body text-[12px] leading-[16px] px-3">
					{footer}
				</Text>
			) : null}
		</View>
	);
};
