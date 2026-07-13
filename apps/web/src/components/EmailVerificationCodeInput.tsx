import { EMAIL_VERIFICATION_CODE_LENGTH } from "@solenne/constants";
import {
	type ClipboardEvent,
	type FormEvent,
	type KeyboardEvent,
	useEffect,
	useRef,
} from "react";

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

export const EmailVerificationCodeInput = ({
	ariaLabel = "Email verification code",
	value,
	onChange,
	onComplete,
	disabled,
	autoFocus,
	hasError,
}: EmailVerificationCodeInputProps) => {
	const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
	const digits = padToLength(sanitizeDigits(value), VERIFICATION_CODE_LENGTH);

	useEffect(() => {
		if (!autoFocus) return;
		inputsRef.current[0]?.focus();
	}, [autoFocus]);

	const setValueWithSideEffects = (next: string) => {
		const sanitized = sanitizeDigits(next).slice(0, VERIFICATION_CODE_LENGTH);
		onChange(sanitized);
		if (sanitized.length === VERIFICATION_CODE_LENGTH) {
			onComplete?.(sanitized);
		}
	};

	const handleInput = (index: number, event: FormEvent<HTMLInputElement>) => {
		const target = event.currentTarget;
		const incoming = sanitizeDigits(target.value);
		if (incoming.length === 0) {
			const next = digits.slice(0, index).join("");
			setValueWithSideEffects(next);
			return;
		}

		const base = sanitizeDigits(value);
		const merged = `${base.slice(0, index)}${incoming}${base.slice(index + incoming.length)}`;
		setValueWithSideEffects(merged);

		const nextFocus = Math.min(
			index + incoming.length,
			VERIFICATION_CODE_LENGTH - 1,
		);
		inputsRef.current[nextFocus]?.focus();
		inputsRef.current[nextFocus]?.select();
	};

	const handleKeyDown = (
		index: number,
		event: KeyboardEvent<HTMLInputElement>,
	) => {
		if (event.key === "Backspace") {
			const base = sanitizeDigits(value);
			if (base[index]) {
				const next = `${base.slice(0, index)}${base.slice(index + 1)}`;
				setValueWithSideEffects(next);
				return;
			}
			if (index > 0) {
				event.preventDefault();
				const previous = inputsRef.current[index - 1];
				const next = `${base.slice(0, index - 1)}${base.slice(index)}`;
				setValueWithSideEffects(next);
				previous?.focus();
				previous?.select();
			}
			return;
		}
		if (event.key === "ArrowLeft" && index > 0) {
			event.preventDefault();
			inputsRef.current[index - 1]?.focus();
			inputsRef.current[index - 1]?.select();
		}
		if (event.key === "ArrowRight" && index < VERIFICATION_CODE_LENGTH - 1) {
			event.preventDefault();
			inputsRef.current[index + 1]?.focus();
			inputsRef.current[index + 1]?.select();
		}
	};

	const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
		event.preventDefault();
		const pasted = sanitizeDigits(event.clipboardData.getData("text"));
		if (!pasted) return;
		setValueWithSideEffects(pasted);
		const focusIndex = Math.min(pasted.length, VERIFICATION_CODE_LENGTH - 1);
		inputsRef.current[focusIndex]?.focus();
		inputsRef.current[focusIndex]?.select();
	};

	return (
		<fieldset
			aria-label={ariaLabel}
			// fieldsets default to min-inline-size: min-content, which blocks shrinking
			className="flex min-w-0 items-center justify-between gap-2 border-0 p-0 m-0 sm:gap-3"
		>
			{digits.map((digit, index) => (
				<input
					// biome-ignore lint/suspicious/noArrayIndexKey: positional inputs
					key={index}
					ref={(node) => {
						inputsRef.current[index] = node;
					}}
					type="text"
					inputMode="numeric"
					autoComplete={index === 0 ? "one-time-code" : "off"}
					maxLength={1}
					value={digit}
					disabled={disabled}
					aria-label={`Digit ${index + 1} of ${VERIFICATION_CODE_LENGTH}`}
					onInput={(event) => handleInput(index, event)}
					onKeyDown={(event) => handleKeyDown(index, event)}
					onPaste={handlePaste}
					onFocus={(event) => event.currentTarget.select()}
					className={
						hasError
							? "h-14 min-w-0 flex-1 max-w-14 rounded-2xl border bg-surface text-center font-display text-2xl text-espresso shadow-sm transition-all outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 border-[color-mix(in_srgb,var(--ui-color-type-deadline)_55%,white)] focus:border-[var(--ui-color-type-deadline)] focus:ring-[color-mix(in_srgb,var(--ui-color-type-deadline)_25%,white)]"
							: "h-14 min-w-0 flex-1 max-w-14 rounded-2xl border bg-surface text-center font-display text-2xl text-espresso shadow-sm transition-all outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 border-oat hover:border-stone focus:border-sage focus:ring-sage-light"
					}
				/>
			))}
		</fieldset>
	);
};

function sanitizeDigits(input: string) {
	return (input ?? "").replace(/\D+/g, "");
}

function padToLength(value: string, length: number) {
	const sliced = value.slice(0, length);
	return Array.from({ length }, (_, index) => sliced[index] ?? "");
}
