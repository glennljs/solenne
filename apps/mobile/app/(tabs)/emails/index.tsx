import { EmailsListScreen } from "@/screens/emails/EmailsListScreen";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

export default function EmailsRoute() {
	return (
		<ScreenScaffold>
			<EmailsListScreen />
		</ScreenScaffold>
	);
}
