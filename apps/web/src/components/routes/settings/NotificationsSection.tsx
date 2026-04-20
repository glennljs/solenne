import { NotificationPreferenceGroup } from "./NotificationPreferenceGroup";
import {
	EMAIL_NOTIFICATION_PREFERENCES,
	PUSH_NOTIFICATION_PREFERENCES,
} from "./settingsData";

export const NotificationsSection = () => (
	<div className="space-y-6">
		<NotificationPreferenceGroup
			title="Email notifications"
			description="Choose what Solenne emails you about."
			preferences={EMAIL_NOTIFICATION_PREFERENCES}
		/>
		<NotificationPreferenceGroup
			title="Push notifications"
			description="Browser push notifications for time-sensitive items."
			preferences={PUSH_NOTIFICATION_PREFERENCES}
		/>
	</div>
);
