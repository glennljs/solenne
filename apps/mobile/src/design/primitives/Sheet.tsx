import type {
	BottomSheetBackdropProps,
	BottomSheetModalProps,
} from "@gorhom/bottom-sheet";
import {
	BottomSheetBackdrop,
	BottomSheetModal,
	BottomSheetScrollView,
	BottomSheetView,
} from "@gorhom/bottom-sheet";
import {
	type ComponentRef,
	forwardRef,
	type ReactNode,
	useCallback,
	useMemo,
} from "react";
import { type StyleProp, Text, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { solenneColors, solenneSpacing } from "@/design/tokens";
import { typography } from "@/design/typography";

export type SheetRef = ComponentRef<typeof BottomSheetModal>;

type SheetProps = {
	children: ReactNode;
	enableDynamicSizing?: BottomSheetModalProps["enableDynamicSizing"];
	onDismiss?: () => void;
	scrollable?: boolean;
	stickyHeader?: ReactNode;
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
		scrollable,
		stickyHeader,
		snapPoints: providedSnapPoints,
		stackBehavior,
		title,
		style,
	},
	ref,
) {
	const insets = useSafeAreaInsets();
	const defaultSnapPoints = useMemo(() => ["88%"], []);
	// When a sheet opts into dynamic sizing it hugs its content (and lifts cleanly
	// above the keyboard), so we don't force the tall default snap point on it.
	const snapPoints =
		providedSnapPoints ??
		(enableDynamicSizing ? undefined : defaultSnapPoints);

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
		[],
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
				width: 44,
			}}
			backgroundStyle={{
				backgroundColor: solenneColors.cream,
				borderTopLeftRadius: 16,
				borderTopRightRadius: 16,
			}}
			enablePanDownToClose
			keyboardBehavior="interactive"
			keyboardBlurBehavior="restore"
			android_keyboardInputMode="adjustResize"
			onDismiss={onDismiss}
			stackBehavior={stackBehavior}
		>
			{scrollable ? (
				<View style={{ flex: 1 }}>
					<View className="gap-4 px-5 pt-3">
						{title ? (
							<Text style={typography.sectionTitle}>{title}</Text>
						) : null}
						{stickyHeader}
					</View>
					<BottomSheetScrollView
						contentContainerStyle={{
							paddingHorizontal: solenneSpacing[5],
							paddingBottom: Math.max(insets.bottom, solenneSpacing[4]),
						}}
						keyboardShouldPersistTaps="handled"
					>
						{children}
					</BottomSheetScrollView>
				</View>
			) : (
				<BottomSheetView
					className="gap-4 px-5 pt-3"
					style={[
						{ paddingBottom: Math.max(insets.bottom, solenneSpacing[4]) },
						style,
					]}
				>
					{title ? <Text style={typography.sectionTitle}>{title}</Text> : null}
					{children}
				</BottomSheetView>
			)}
		</BottomSheetModal>
	);
});
