import { Stack } from "expo-router";

import { fontFamilies } from "@/design/fonts";
import { solenneColors } from "@/design/tokens";
import { HeaderBackButton } from "@/navigation/HeaderBackButton";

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
			<Stack.Screen
				name="index"
				options={{ headerShown: false, title: "Emails" }}
			/>
			<Stack.Screen
				name="[messageId]"
				options={{
					title: "Email",
					headerBackVisible: false,
					headerLeft: () => <HeaderBackButton title="Emails" />,
				}}
			/>
		</Stack>
	);
}
