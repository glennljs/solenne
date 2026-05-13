import { useLocalSearchParams } from "expo-router";

import { EmailDetailScreen } from "@/screens/emails/EmailDetailScreen";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

export default function EmailDetailRoute() {
	const { messageId, from, highlight } = useLocalSearchParams<{
		messageId: string;
		from?: "inbox" | "emails";
		highlight?: string;
	}>();

	return (
		<ScreenScaffold avoidKeyboard>
			<EmailDetailScreen
				messageId={messageId ?? ""}
				from={from}
				highlight={highlight}
			/>
		</ScreenScaffold>
	);
}
