import {
	BottomSheetModal,
	BottomSheetBackdrop,
	BottomSheetView,
} from "@gorhom/bottom-sheet";
import type {
	BottomSheetBackdropProps,
	BottomSheetModalProps,
} from "@gorhom/bottom-sheet";
import { type ComponentRef, forwardRef, type ReactNode } from "react";
import { useCallback, useMemo } from "react";
import { Text, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { solenneColors, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";

export type SheetRef = ComponentRef<typeof BottomSheetModal>;

type SheetProps = {
	children: ReactNode;
	enableDynamicSizing?: BottomSheetModalProps["enableDynamicSizing"];
	onDismiss?: () => void;
	snapPoints?: BottomSheetModalProps["snapPoints"];
	stackBehavior?: BottomSheetModalProps["stackBehavior"];
	title?: string;
	style?: StyleProp<ViewStyle>;
};

export const Sheet = forwardRef<SheetRef, SheetProps>(function Sheet(
	{
		children,
		enableDynamicSizing,
		onDismiss,
		snapPoints: providedSnapPoints,
		stackBehavior,
		title,
		style,
	},
	ref,
) {
	const insets = useSafeAreaInsets();
	const defaultSnapPoints = useMemo(() => ["88%"], []);
	const snapPoints = providedSnapPoints ?? defaultSnapPoints;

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
			enableDynamicSizing={enableDynamicSizing}
			backdropComponent={renderBackdrop}
			handleIndicatorStyle={{
				backgroundColor: solenneColors.stone,
				height: 4,
				width: 44
			}}
			backgroundStyle={{
				backgroundColor: solenneColors.cream,
				borderTopLeftRadius: 16,
				borderTopRightRadius: 16
			}}
			enablePanDownToClose
			keyboardBehavior="interactive"
			keyboardBlurBehavior="restore"
			android_keyboardInputMode="adjustResize"
			onDismiss={onDismiss}
			stackBehavior={stackBehavior}
		>
			<BottomSheetView
				className="gap-4 px-5 pt-3"
				style={[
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
