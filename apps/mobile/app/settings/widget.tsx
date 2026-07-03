import { AuthenticatedRouteGate } from "@/auth/AuthenticatedRouteGate";
import { WidgetTutorialScreen } from "@/screens/settings/WidgetTutorialScreen";

export default function WidgetTutorialRoute() {
	return (
		<AuthenticatedRouteGate>
			<WidgetTutorialScreen />
		</AuthenticatedRouteGate>
	);
}
