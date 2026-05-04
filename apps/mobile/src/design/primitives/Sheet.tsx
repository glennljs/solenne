import type { ReactNode } from "react";
import {
	Modal,
	Pressable,
	StyleSheet,
	Text,
	View,
	type StyleProp,
	type ViewStyle
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
	solenneColors,
	solenneOverlay,
	solenneRadii,
	solenneSpacing
} from "@/design/tokens";
import { typography } from "@/design/typography";

type SheetProps = {
	children: ReactNode;
	onOpenChange: (open: boolean) => void;
	open: boolean;
	title?: string;
	style?: StyleProp<ViewStyle>;
};

export const Sheet = ({ children, onOpenChange, open, title, style }: SheetProps) => {
	const insets = useSafeAreaInsets();

	return (
		<Modal
			animationType="slide"
			onRequestClose={() => onOpenChange(false)}
			transparent
			visible={open}
		>
			<View style={styles.root}>
				<Pressable
					accessibilityLabel="Close sheet"
					style={styles.overlay}
					onPress={() => onOpenChange(false)}
				/>
				<View
					style={[
						styles.content,
						{ paddingBottom: Math.max(insets.bottom, solenneSpacing[4]) },
						style
					]}
				>
					<View style={styles.handle} />
					{title ? <Text style={typography.sectionTitle}>{title}</Text> : null}
					{children}
				</View>
			</View>
		</Modal>
	);
};

const styles = StyleSheet.create({
	root: {
		flex: 1,
		justifyContent: "flex-end"
	},
	overlay: {
		...StyleSheet.absoluteFillObject,
		backgroundColor: solenneOverlay.scrim
	},
	content: {
		backgroundColor: solenneColors.cream,
		borderTopLeftRadius: solenneRadii.xl,
		borderTopRightRadius: solenneRadii.xl,
		gap: solenneSpacing[4],
		maxHeight: "88%",
		paddingHorizontal: solenneSpacing[5],
		paddingTop: solenneSpacing[3]
	},
	handle: {
		alignSelf: "center",
		backgroundColor: solenneColors.stone,
		borderRadius: solenneRadii.full,
		height: 4,
		width: 44
	}
});
