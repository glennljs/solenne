import { SettingsRow } from "./SettingsRow";
import { SettingsToggle } from "./SettingsToggle";
import type { NotificationPreference } from "./settingsTypes";

type NotificationPreferenceRowProps = {
	preference: NotificationPreference;
};

export const NotificationPreferenceRow = ({
	preference,
}: NotificationPreferenceRowProps) => (
	<SettingsRow
		title={preference.title}
		description={preference.desc}
		action={<SettingsToggle defaultOn={preference.defaultOn} disabled />}
	/>
);
