import type { ReactNode } from "react";
import {
	Modal,
	Pressable,
	type StyleProp,
	Text,
	View,
	type ViewStyle,
} from "react-native";

import { Button } from "@/design/primitives/Button";
import { solenneOverlay } from "@/design/tokens";
import { typography } from "@/design/typography";

type AlertDialogProps = {
	cancelLabel?: string;
	children?: ReactNode;
	confirmLabel: string;
	confirmDisabled?: boolean;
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
	confirmDisabled = false,
	description,
	onConfirm,
	onOpenChange,
	open,
	style,
	title,
}: AlertDialogProps) => (
	<Modal
		animationType="fade"
		onRequestClose={() => onOpenChange(false)}
		transparent
		visible={open}
	>
		<View className="flex-1 items-center justify-center p-5">
			<Pressable
				className="absolute inset-0"
				style={{ backgroundColor: solenneOverlay.scrimStrong }}
				onPress={() => onOpenChange(false)}
			/>
			<View
				accessibilityRole="alert"
				className="bg-surface border-oat border rounded-lg gap-5 max-w-[420px] p-5 w-full"
				style={style}
			>
				<View className="gap-2">
					<Text style={typography.sectionTitle}>{title}</Text>
					<Text style={typography.body}>{description}</Text>
					{children}
				</View>
				<View className="flex-row gap-3">
					<Button
						style={{ flex: 1 }}
						variant="outline"
						onPress={() => onOpenChange(false)}
					>
						{cancelLabel}
					</Button>
					<Button
						disabled={confirmDisabled}
						style={{ flex: 1 }}
						variant="danger"
						onPress={onConfirm}
					>
						{confirmLabel}
					</Button>
				</View>
			</View>
		</View>
	</Modal>
);
