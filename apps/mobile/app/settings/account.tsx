import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { AccountSettingsScreen } from "@/screens/settings/AccountSettingsScreen";

export default function AccountSettingsRoute() {
	return (
		<AuthenticatedRouteGate>
			<AccountSettingsScreen />
		</AuthenticatedRouteGate>
	);
}
