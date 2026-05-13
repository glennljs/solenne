import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { NotificationsSettingsScreen } from "@/screens/settings/NotificationsSettingsScreen";

export default function NotificationsSettingsRoute() {
	return (
		<AuthenticatedRouteGate>
			<NotificationsSettingsScreen />
		</AuthenticatedRouteGate>
	);
}
