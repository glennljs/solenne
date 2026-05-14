import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import clsx from "clsx";
import { useState } from "react";
import { TextInput, type TextInputProps } from "react-native";

import { solenneColors } from "@/design/tokens";

type InputProps = TextInputProps & {
	bottomSheet?: boolean;
};

export const Input = ({
	bottomSheet,
	onFocus,
	onBlur,
	style,
	...props
}: InputProps) => {
	const [focused, setFocused] = useState(false);
	const Component = bottomSheet ? BottomSheetTextInput : TextInput;

	return (
		<Component
			placeholderTextColor={solenneColors.espresso50}
			className={clsx(
				"bg-surface border border-oat rounded-lg text-espresso font-body text-[16px] min-h-[44px] px-[14px] py-[10px]",
				focused && "border-sage",
			)}
			style={style}
			onBlur={(event) => {
				setFocused(false);
				onBlur?.(event);
			}}
			onFocus={(event) => {
				setFocused(true);
				onFocus?.(event);
			}}
			{...props}
		/>
	);
};
