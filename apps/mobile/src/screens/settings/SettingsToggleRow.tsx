import { MockToggle } from "./MockToggle";
import { type SettingsFeatherIconName, SettingsRow } from "./SettingsRow";

type SettingsToggleRowProps = {
	icon?: SettingsFeatherIconName;
	iconBackground?: string;
	iconColor?: string;
	label: string;
	description?: string;
	value: boolean;
	onChange: (value: boolean) => void;
	disabled?: boolean;
};

export const SettingsToggleRow = ({
	icon,
	iconBackground,
	iconColor,
	label,
	description,
	value,
	onChange,
	disabled,
}: SettingsToggleRowProps) => (
	<SettingsRow
		icon={icon}
		iconBackground={iconBackground}
		iconColor={iconColor}
		label={label}
		description={description}
		rightSlot={
			<MockToggle value={value} onChange={onChange} disabled={disabled} />
		}
	/>
);
