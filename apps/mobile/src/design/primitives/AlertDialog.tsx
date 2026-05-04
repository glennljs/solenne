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

import { Button } from "@/design/primitives/Button";
import {
	solenneColors,
	solenneOverlay,
	solenneRadii,
	solenneSpacing
} from "@/design/tokens";
import { typography } from "@/design/typography";

type AlertDialogProps = {
	cancelLabel?: string;
	children?: ReactNode;
	confirmLabel: string;
	description: string;
	onConfirm: () => void;
	onOpenChange: (open: boolean) => void;
	open: boolean;
	style?: StyleProp<ViewStyle>;
	title: string;
};

export const AlertDialog = ({
	cancelLabel = "Cancel",
	children,
	confirmLabel,
	description,
	onConfirm,
	onOpenChange,
	open,
	style,
	title
}: AlertDialogProps) => (
	<Modal animationType="fade" onRequestClose={() => onOpenChange(false)} transparent visible={open}>
		<View style={styles.root}>
			<Pressable style={styles.overlay} onPress={() => onOpenChange(false)} />
			<View accessibilityRole="alert" style={[styles.content, style]}>
				<View style={styles.copy}>
					<Text style={typography.sectionTitle}>{title}</Text>
					<Text style={typography.body}>{description}</Text>
					{children}
				</View>
				<View style={styles.actions}>
					<Button style={styles.action} variant="outline" onPress={() => onOpenChange(false)}>
						{cancelLabel}
					</Button>
					<Button style={styles.action} variant="danger" onPress={onConfirm}>
						{confirmLabel}
					</Button>
				</View>
			</View>
		</View>
	</Modal>
);

const styles = StyleSheet.create({
	root: {
		alignItems: "center",
		flex: 1,
		justifyContent: "center",
		padding: solenneSpacing[5]
	},
	overlay: {
		...StyleSheet.absoluteFillObject,
		backgroundColor: solenneOverlay.scrimStrong
	},
	content: {
		backgroundColor: solenneColors.surface,
		borderColor: solenneColors.oat,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		gap: solenneSpacing[5],
		maxWidth: 420,
		padding: solenneSpacing[5],
		width: "100%"
	},
	copy: {
		gap: solenneSpacing[2]
	},
	actions: {
		flexDirection: "row",
		gap: solenneSpacing[3]
	},
	action: {
		flex: 1
	}
});
