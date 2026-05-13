import {
	BottomSheetScrollView,
	BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import clsx from "clsx";
import { useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { Label } from "@/design/primitives/Label";
import type { SheetRef } from "@/design/primitives/Sheet";
import { Sheet } from "@/design/primitives/Sheet";
import { solenneColors } from "@/design/tokens";

type SelectOption = {
	label: string;
	value: string;
};

type SelectProps = {
	label?: string;
	onValueChange: (value: string) => void;
	options: SelectOption[];
	placeholder?: string;
	searchable?: boolean;
	searchPlaceholder?: string;
	value?: string;
};

export const Select = ({
	label,
	onValueChange,
	options,
	placeholder = "Select",
	searchable = false,
	searchPlaceholder = "Search",
	value,
}: SelectProps) => {
	const sheetRef = useRef<SheetRef>(null);
	const [isTriggerPressed, setIsTriggerPressed] = useState(false);
	const [query, setQuery] = useState("");
	const selectedOption = options.find((option) => option.value === value);
	const filteredOptions = useMemo(() => {
		if (!searchable) return options;
		const normalized = query.trim().toLowerCase();
		if (!normalized) return options;
		return options.filter(
			(option) =>
				option.label.toLowerCase().includes(normalized) ||
				option.value.toLowerCase().includes(normalized),
		);
	}, [options, query, searchable]);

	return (
		<View className="gap-2">
			{label ? <Label>{label}</Label> : null}
			<Pressable
				accessibilityRole="button"
				className={clsx(
					"items-center bg-surface border border-oat rounded-lg flex-row justify-between min-h-[44px] px-[14px] py-[10px]",
					isTriggerPressed && "bg-surface-hover",
				)}
				onPressIn={() => setIsTriggerPressed(true)}
				onPressOut={() => setIsTriggerPressed(false)}
				onPress={() => sheetRef.current?.present()}
			>
				<Text
					className={clsx(
						"text-espresso flex-1 text-[16px]",
						!selectedOption && "text-espresso-50",
					)}
					style={{ fontFamily: fontFamilies.bodyRegular }}
				>
					{selectedOption?.label ?? placeholder}
				</Text>
				{/* CSS triangle — must stay inline */}
				<View
					style={{
						borderLeftColor: "transparent",
						borderLeftWidth: 5,
						borderRightColor: "transparent",
						borderRightWidth: 5,
						borderStyle: "solid",
						borderTopColor: solenneColors.espresso50,
						borderTopWidth: 6,
						height: 0,
						marginLeft: 8,
						width: 0,
					}}
				/>
			</Pressable>
			<Sheet
				ref={sheetRef}
				enableDynamicSizing={!searchable}
				onDismiss={() => setQuery("")}
				stackBehavior="push"
				style={searchable ? { flex: 1 } : undefined}
				title={label ?? placeholder}
			>
				{searchable ? (
					<BottomSheetTextInput
						autoCapitalize="none"
						autoCorrect={false}
						className="bg-surface border border-oat font-body mb-2 min-h-[44px] px-[14px] py-[10px] rounded-lg text-[16px] text-espresso"
						onChangeText={setQuery}
						placeholder={searchPlaceholder}
						placeholderTextColor={solenneColors.espresso50}
						value={query}
					/>
				) : null}
				<BottomSheetScrollView
					contentContainerStyle={{ gap: 8 }}
					keyboardShouldPersistTaps="handled"
					style={searchable ? { flex: 1 } : undefined}
				>
					{filteredOptions.length === 0 ? (
						<Text
							className="text-espresso-50 px-4 py-3 text-[14px]"
							style={{ fontFamily: fontFamilies.bodyRegular }}
						>
							No matches
						</Text>
					) : (
						filteredOptions.map((option) => {
							const selected = option.value === value;

							return (
								<Pressable
									key={option.value}
									accessibilityRole="button"
									className={clsx(
										"rounded-md px-4 py-3",
										selected && "bg-sage-light",
									)}
									onPress={() => {
										onValueChange(option.value);
										sheetRef.current?.dismiss();
									}}
								>
									<Text
										className={clsx(
											"text-espresso text-[16px]",
											selected && "text-sage-dark",
										)}
										style={{
											fontFamily: selected
												? fontFamilies.bodyBold
												: fontFamilies.bodyRegular,
										}}
									>
										{option.label}
									</Text>
								</Pressable>
							);
						})
					)}
				</BottomSheetScrollView>
			</Sheet>
		</View>
	);
};
