import { EMAIL_VERIFICATION_CODE_LENGTH } from "@solenne/constants";
import { useEffect, useRef } from "react";
import {
	type NativeSyntheticEvent,
	Pressable,
	StyleSheet,
	Text,
	TextInput,
	type TextInputKeyPressEventData,
	View,
} from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";

export const VERIFICATION_CODE_LENGTH = EMAIL_VERIFICATION_CODE_LENGTH;

type EmailVerificationCodeInputProps = {
	ariaLabel?: string;
	value: string;
	onChange: (next: string) => void;
	onComplete?: (code: string) => void;
	disabled?: boolean;
	autoFocus?: boolean;
	hasError?: boolean;
};

const sanitizeDigits = (input: string) => (input ?? "").replace(/\D+/g, "");

const FOCUS_BORDER = solenneColors.sage;
const FOCUS_RING = mixColor(solenneColors.sage, 0.12);
const ERROR_BORDER = mixColor(solenneColors.typeDeadline, 0.6);
const ERROR_RING = mixColor(solenneColors.typeDeadline, 0.08);
const IDLE_BORDER = solenneColors.oat;
const FILLED_BORDER = solenneColors.stone;

export const EmailVerificationCodeInput = ({
	ariaLabel = "Email verification code",
	value,
	onChange,
	onComplete,
	disabled,
	autoFocus,
	hasError,
}: EmailVerificationCodeInputProps) => {
	const sanitized = sanitizeDigits(value);
	const inputRef = useRef<TextInput | null>(null);

	useEffect(() => {
		if (!autoFocus) return;
		const handle = setTimeout(() => {
			inputRef.current?.focus();
		}, 150);
		return () => clearTimeout(handle);
	}, [autoFocus]);

	const focusedIndex = Math.min(sanitized.length, VERIFICATION_CODE_LENGTH - 1);

	const handleChangeText = (next: string) => {
		const cleaned = sanitizeDigits(next).slice(0, VERIFICATION_CODE_LENGTH);
		onChange(cleaned);
		if (cleaned.length === VERIFICATION_CODE_LENGTH) {
			onComplete?.(cleaned);
		}
	};

	const handleKeyPress = (
		event: NativeSyntheticEvent<TextInputKeyPressEventData>,
	) => {
		if (event.nativeEvent.key === "Backspace" && sanitized.length > 0) {
			onChange(sanitized.slice(0, -1));
		}
	};

	return (
		<Pressable
			accessibilityRole="none"
			onPress={() => inputRef.current?.focus()}
			disabled={disabled}
		>
			<View className="flex-row items-center justify-between gap-2">
				{Array.from({ length: VERIFICATION_CODE_LENGTH }).map((_, index) => {
					const digit = sanitized[index] ?? "";
					const isFocused = !disabled && index === focusedIndex;
					const isFilled = digit.length > 0;

					return (
						<View
							// biome-ignore lint/suspicious/noArrayIndexKey: positional
							key={index}
							style={[
								styles.cell,
								isFilled && styles.cellFilled,
								isFocused && styles.cellFocused,
								hasError && styles.cellError,
							]}
						>
							<Text className="text-espresso font-display text-[28px]">
								{digit}
							</Text>
						</View>
					);
				})}
			</View>
			<TextInput
				ref={inputRef}
				value={sanitized}
				onChangeText={handleChangeText}
				onKeyPress={handleKeyPress}
				keyboardType="number-pad"
				inputMode="numeric"
				textContentType="oneTimeCode"
				autoComplete="one-time-code"
				maxLength={VERIFICATION_CODE_LENGTH}
				editable={!disabled}
				caretHidden
				selectionColor="transparent"
				style={styles.hiddenInput}
				accessibilityLabel={ariaLabel}
			/>
		</Pressable>
	);
};

const styles = StyleSheet.create({
	cell: {
		alignItems: "center",
		backgroundColor: solenneColors.surface,
		borderColor: IDLE_BORDER,
		borderRadius: 14,
		borderWidth: 1.5,
		flexBasis: 0,
		flexGrow: 1,
		flexShrink: 1,
		height: 60,
		justifyContent: "center",
		maxWidth: 48,
		shadowColor: "#1e1b15",
		shadowOffset: { width: 0, height: 1 },
		shadowOpacity: 0.04,
		shadowRadius: 2,
	},
	cellFilled: {
		borderColor: FILLED_BORDER,
	},
	cellFocused: {
		borderColor: FOCUS_BORDER,
		shadowColor: FOCUS_RING,
		shadowOffset: { width: 0, height: 0 },
		shadowOpacity: 1,
		shadowRadius: 6,
	},
	cellError: {
		borderColor: ERROR_BORDER,
		shadowColor: ERROR_RING,
	},
	hiddenInput: {
		bottom: 0,
		left: 0,
		opacity: 0,
		position: "absolute",
		right: 0,
		top: 0,
	},
});
