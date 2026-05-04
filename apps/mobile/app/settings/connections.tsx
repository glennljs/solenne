import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { ConnectionsSettingsScreen } from "@/screens/settings/ConnectionsSettingsScreen";

export default function ConnectionsSettingsRoute() {
	return (
		<AuthenticatedRouteGate>
			<ConnectionsSettingsScreen />
		</AuthenticatedRouteGate>
	);
}
