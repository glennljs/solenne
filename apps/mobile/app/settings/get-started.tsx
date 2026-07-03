import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { GetStartedSettingsScreen } from "@/screens/settings/GetStartedSettingsScreen";

export default function GetStartedSettingsRoute() {
	return (
		<AuthenticatedRouteGate>
			<GetStartedSettingsScreen />
		</AuthenticatedRouteGate>
	);
}
