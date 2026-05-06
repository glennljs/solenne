import {
	BottomSheetModal,
	BottomSheetBackdrop,
	BottomSheetView
} from "@gorhom/bottom-sheet";
import type {
	BottomSheetBackdropProps,
	BottomSheetModalProps
} from "@gorhom/bottom-sheet";
import { type ComponentRef, forwardRef, type ReactNode } from "react";
import { useCallback, useMemo } from "react";
import { StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
	solenneColors,
	solenneRadii,
	solenneSpacing
} from "@/design/tokens";
import { typography } from "@/design/typography";

export type SheetRef = ComponentRef<typeof BottomSheetModal>;

type SheetProps = {
	children: ReactNode;
	onDismiss?: () => void;
	stackBehavior?: BottomSheetModalProps["stackBehavior"];
	title?: string;
	style?: StyleProp<ViewStyle>;
};

export const Sheet = forwardRef<SheetRef, SheetProps>(function Sheet(
	{ children, onDismiss, stackBehavior, title, style },
	ref
) {
	const insets = useSafeAreaInsets();
	const snapPoints = useMemo(() => ["88%"], []);

	const renderBackdrop = useCallback(
		(props: BottomSheetBackdropProps) => (
			<BottomSheetBackdrop
				{...props}
				appearsOnIndex={0}
				disappearsOnIndex={-1}
				opacity={0.4}
				pressBehavior="close"
			/>
		),
		[]
	);

	return (
		<BottomSheetModal
			ref={ref}
			snapPoints={snapPoints}
			backdropComponent={renderBackdrop}
			handleIndicatorStyle={styles.handle}
			backgroundStyle={styles.background}
			enablePanDownToClose
			onDismiss={onDismiss}
			stackBehavior={stackBehavior}
		>
			<BottomSheetView
				style={[
					styles.content,
					{ paddingBottom: solenneSpacing[4] + insets.bottom },
					style
				]}
			>
				{title ? <Text style={typography.sectionTitle}>{title}</Text> : null}
				{children}
			</BottomSheetView>
		</BottomSheetModal>
	);
});

const styles = StyleSheet.create({
	background: {
		backgroundColor: solenneColors.cream,
		borderTopLeftRadius: solenneRadii.xl,
		borderTopRightRadius: solenneRadii.xl
	},
	handle: {
		backgroundColor: solenneColors.stone,
		height: 4,
		width: 44
	},
	content: {
		gap: solenneSpacing[4],
		paddingBottom: solenneSpacing[4],
		paddingHorizontal: solenneSpacing[5],
		paddingTop: solenneSpacing[3]
	}
});
