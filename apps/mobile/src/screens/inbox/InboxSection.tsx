import { Children, Fragment, type ComponentProps, type ReactNode } from "react";
import { Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { Card } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";

import { SectionEyebrow, type SectionTone } from "./SectionEyebrow";
import { SectionRowDivider } from "./SectionRowDivider";

type FeatherIconName = ComponentProps<typeof Feather>["name"];

type InboxSectionProps = {
	title: string;
	count: number;
	tone: SectionTone;
	icon: FeatherIconName;
	emptyMessage: string;
	children: ReactNode;
	testID?: string;
};

export const InboxSection = ({
	title,
	count,
	tone,
	icon,
	emptyMessage,
	children,
	testID
}: InboxSectionProps) => {
	const items = Children.toArray(children);
	const hasItems = items.length > 0;

	return (
		<View testID={testID}>
			<SectionEyebrow title={title} count={count} tone={tone} icon={icon} />
			{hasItems ? (
				<Card padding="none" className="overflow-hidden py-1">
					{items.map((child, index) => (
						<Fragment key={index}>
							{index > 0 ? <SectionRowDivider /> : null}
							{child}
						</Fragment>
					))}
				</Card>
			) : (
				<View
					className="rounded-lg border px-4 py-3"
					style={{
						borderColor: mixColor(solenneColors.stone, 0.5),
						borderStyle: "dashed"
					}}
				>
					<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">{emptyMessage}</Text>
				</View>
			)}
		</View>
	);
};
