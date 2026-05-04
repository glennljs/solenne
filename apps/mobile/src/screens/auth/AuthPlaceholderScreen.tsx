import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button, Card } from "@/design/primitives";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";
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
			<View style={styles.spacer} />
			<Card padding="lg" style={styles.card}>
				<Text style={styles.eyebrow}>{screenCopy.eyebrow}</Text>
				<Text style={styles.title}>{screenCopy.title}</Text>
				<Text style={styles.body}>{screenCopy.body}</Text>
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

const styles = StyleSheet.create({
	spacer: {
		height: solenneSpacing[10]
	},
	card: {
		gap: solenneSpacing[4]
	},
	eyebrow: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 12,
		letterSpacing: 1.2,
		textTransform: "uppercase"
	},
	title: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 30,
		lineHeight: 36
	},
	body: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 16,
		lineHeight: 24
	}
});
