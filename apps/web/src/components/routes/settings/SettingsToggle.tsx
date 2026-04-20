import { useState } from "react";

type SettingsToggleProps = {
	defaultOn?: boolean;
	disabled?: boolean;
};

export const SettingsToggle = ({
	defaultOn = false,
	disabled = false,
}: SettingsToggleProps) => {
	const [on, setOn] = useState(defaultOn);

	return (
		<button
			type="button"
			aria-pressed={on}
			disabled={disabled}
			onClick={() => setOn(!on)}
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
