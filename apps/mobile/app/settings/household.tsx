import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { HouseholdSettingsScreen } from "@/screens/settings/HouseholdSettingsScreen";

export default function HouseholdSettingsRoute() {
	return (
		<AuthenticatedRouteGate>
			<HouseholdSettingsScreen />
		</AuthenticatedRouteGate>
	);
}
