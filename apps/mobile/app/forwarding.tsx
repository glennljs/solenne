import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { ForwardingSetupScreen } from "@/screens/onboarding/ForwardingSetupScreen";

export default function ForwardingRoute() {
	return (
		<AuthenticatedRouteGate>
			<ForwardingSetupScreen />
		</AuthenticatedRouteGate>
	);
}
