import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { BillingSettingsScreen } from "@/screens/settings/BillingSettingsScreen";

export default function BillingSettingsRoute() {
	return (
		<AuthenticatedRouteGate>
			<BillingSettingsScreen />
		</AuthenticatedRouteGate>
	);
}
