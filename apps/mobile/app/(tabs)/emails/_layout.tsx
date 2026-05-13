import { Stack } from "expo-router";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";

export default function EmailsLayout() {
	return (
		<Stack
			screenOptions={{
				contentStyle: { backgroundColor: solenneColors.cream },
				headerStyle: { backgroundColor: solenneColors.cream },
				headerShadowVisible: false,
				headerTintColor: solenneColors.sageDark,
				headerTitleStyle: {
					color: solenneColors.espresso,
					fontFamily: fontFamilies.bodyBold,
					fontSize: 16,
				},
			}}
		>
			<Stack.Screen name="index" options={{ headerShown: false }} />
			<Stack.Screen
				name="[messageId]"
				options={{ title: "Email", headerBackTitle: "Emails" }}
			/>
		</Stack>
	);
}
