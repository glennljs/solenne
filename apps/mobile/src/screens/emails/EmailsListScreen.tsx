import { useRouter } from "expo-router";
import { Text, View } from "react-native";

import { typography } from "@/design/typography";

import { messageViews } from "./data";
import { EmailCard } from "./EmailCard";

export const EmailsListScreen = () => {
	const router = useRouter();

	return (
		<View className="gap-4">
			<View className="gap-1">
				<Text style={typography.eyebrow}>
					Ingested emails
				</Text>
				<Text style={typography.title}>
					Emails
				</Text>
			</View>

			<View className="gap-3">
				{messageViews.map((message) => (
					<EmailCard
						key={message._id}
						message={message}
						onPress={() => router.push(`/emails/${encodeURIComponent(message._id)}`)}
					/>
				))}
			</View>
		</View>
	);
};
