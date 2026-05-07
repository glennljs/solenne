import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

import { messageViews } from "./data";
import { EmailCard } from "./EmailCard";

export const EmailsListScreen = () => {
	const router = useRouter();

	return (
		<View className="gap-4">
			<Text
				style={[{ fontFamily: fontFamilies.displayBold }]}
				className="text-espresso text-[30px] tracking-[-0.5px] leading-[36px]"
			>
				Emails
			</Text>

			<View className="items-center flex-row gap-2 pt-1">
				<Feather name="mail" size={18} color={solenneColors.espresso} />
				<Text
					style={[{ fontFamily: fontFamilies.displayBold }]}
					className="text-espresso text-[20px] tracking-[-0.2px] leading-[26px]"
				>
					Ingested emails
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
