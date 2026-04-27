import { useState } from "react";

type SettingsToggleProps = {
	ariaLabel?: string;
	checked?: boolean;
	defaultOn?: boolean;
	disabled?: boolean;
	onChange?: (next: boolean) => void;
};

export const SettingsToggle = ({
	ariaLabel,
	checked,
	defaultOn = false,
	disabled = false,
	onChange,
}: SettingsToggleProps) => {
	const [internalOn, setInternalOn] = useState(defaultOn);
	const on = checked ?? internalOn;
	const setOn = (next: boolean) => {
		if (checked === undefined) setInternalOn(next);
		onChange?.(next);
	};

	return (
		<button
			type="button"
			aria-checked={on}
			aria-label={ariaLabel}
			disabled={disabled}
			onClick={() => setOn(!on)}
			role="switch"
			className={`relative h-6 w-10 rounded-full border-none transition-colors ${
				on ? "bg-sage" : "bg-oat"
			} ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
		>
			<span
				className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
					on ? "left-0.5 translate-x-4" : "left-0.5"
				}`}
			/>
		</button>
	);
};
