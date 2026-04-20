import { NotificationPreferenceRow } from "./NotificationPreferenceRow";
import { SettingsList } from "./SettingsList";
import { SettingsSection } from "./SettingsSection";
import type { NotificationPreference } from "./settingsTypes";

type NotificationPreferenceGroupProps = {
	title: string;
	description: string;
	preferences: NotificationPreference[];
};

export const NotificationPreferenceGroup = ({
	title,
	description,
	preferences,
}: NotificationPreferenceGroupProps) => (
	<SettingsSection title={title} description={description}>
		<SettingsList>
			{preferences.map((preference) => (
				<NotificationPreferenceRow
					key={preference.title}
					preference={preference}
				/>
			))}
		</SettingsList>
	</SettingsSection>
);
