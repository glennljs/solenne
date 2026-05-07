import { useRouter } from "expo-router";
import { View } from "react-native";
import { Text } from "react-native";

import { Button, Card } from "@/design/primitives";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

type AuthPlaceholderScreenProps = {
	mode: "signIn" | "signUp" | "onboarding";
};

const copy = {
	signIn: {
		eyebrow: "Sign in",
		title: "Welcome back to Solenne.",
		body: "Password, email verification, and Google sign-in controls are the next M03 slice. This route is ready for the real auth form."
	},
	signUp: {
		eyebrow: "Sign up",
		title: "Create your Solenne account.",
		body: "This signed-out route is in place so native auth can be wired without changing the router shape again."
	},
	onboarding: {
		eyebrow: "Onboarding",
		title: "Set up your household.",
		body: "Authenticated users without a household now land here. The full create/join flow remains in M05."
	}
} as const;

export const AuthPlaceholderScreen = ({ mode }: AuthPlaceholderScreenProps) => {
	const screenCopy = copy[mode];
	const router = useRouter();

	return (
		<ScreenScaffold>
			<View className="h-10" />
			<Card padding="lg" className="gap-4">
				<Text className="text-sage-dark font-mono-medium text-[12px] tracking-[1.2px] uppercase">
					{screenCopy.eyebrow}
				</Text>
				<Text className="text-espresso font-display text-[30px] leading-[36px]">
					{screenCopy.title}
				</Text>
				<Text className="text-espresso-75 font-body text-[16px] leading-[24px]">
					{screenCopy.body}
				</Text>
				{mode === "signIn" ? (
					<Button
						accessibilityLabel="Create account"
						variant="secondary"
						onPress={() => router.push("/sign-up")}
					>
						Create account
					</Button>
				) : null}
			</Card>
		</ScreenScaffold>
	);
};
