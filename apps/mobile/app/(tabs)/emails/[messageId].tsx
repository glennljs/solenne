import { useLocalSearchParams } from "expo-router";

import { EmailDetailScreen } from "@/screens/emails/EmailDetailScreen";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

export default function EmailDetailRoute() {
	const { messageId } = useLocalSearchParams<{ messageId: string }>();

	return (
		<ScreenScaffold>
			<EmailDetailScreen messageId={messageId ?? ""} />
		</ScreenScaffold>
	);
}
