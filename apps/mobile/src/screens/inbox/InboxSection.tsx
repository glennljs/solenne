import { Children, Fragment, type ComponentProps, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { mixColor, solenneColors, solenneRadii, solenneSpacing } from "@/design/tokens";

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
};

export const InboxSection = ({
	title,
	count,
	tone,
	icon,
	emptyMessage,
	children
}: InboxSectionProps) => {
	const items = Children.toArray(children);
	const hasItems = items.length > 0;

	return (
		<View>
			<SectionEyebrow title={title} count={count} tone={tone} icon={icon} />
			{hasItems ? (
				<Card padding="none" style={styles.listCard}>
					{items.map((child, index) => (
						<Fragment key={index}>
							{index > 0 ? <SectionRowDivider /> : null}
							{child}
						</Fragment>
					))}
				</Card>
			) : (
				<View style={styles.emptyState}>
					<Text style={styles.emptyText}>{emptyMessage}</Text>
				</View>
			)}
		</View>
	);
};

const styles = StyleSheet.create({
	listCard: {
		overflow: "hidden",
		paddingVertical: solenneSpacing[1]
	},
	emptyState: {
		borderColor: mixColor(solenneColors.stone, 0.5),
		borderRadius: solenneRadii.lg,
		borderStyle: "dashed",
		borderWidth: 1,
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[3]
	},
	emptyText: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 13,
		lineHeight: 18
	}
});
