import { Ionicons } from "@expo/vector-icons";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { Link, Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
	KeyboardAvoidingView,
	Platform,
	Pressable,
	StyleSheet,
	Text,
	View
} from "react-native";

import { getSignInErrorMessage, getSignUpErrorMessage } from "@/auth/authErrors";
import {
	buildEmailVerificationRedirectTo,
	getAlternateAuthHref,
	getAuthCompletionHref,
	readAuthRedirectState,
	type AuthCompletionTarget
} from "@/auth/authRedirects";
import { Button, Card, Input } from "@/design/primitives";
import {
	mixColor,
	solenneColors
} from "@/design/tokens";
import { ScreenScaffold } from "@/screens/ScreenScaffold";

type PasswordAuthFlow = "signIn" | "signUp";

type PasswordAuthScreenProps = {
	flow: PasswordAuthFlow;
};

const authCopy = {
	signIn: {
		pill: "Welcome back",
		title: "Sign in to your family inbox",
		subtitle:
			"Pick up where you left off with your calendar, to-dos, and extracted items.",
		submitLabel: "Sign in",
		submittingLabel: "Signing in",
		alternatePrompt: "New here?",
		alternateActionLabel: "Create an account",
		alternateTo: "/sign-up",
		defaultTo: "/inbox",
		failureLogMessage: "Sign in failed"
	},
	signUp: {
		pill: "Get started",
		title: "Create your family inbox",
		subtitle:
			"One shared place for school email, calendar, and to-dos, set up in a few minutes.",
		submitLabel: "Create account",
		submittingLabel: "Creating account",
		alternatePrompt: "Already have an account?",
		alternateActionLabel: "Sign in",
		alternateTo: "/sign-in",
		defaultTo: "/onboarding",
		failureLogMessage: "Sign up failed"
	}
} as const satisfies Record<
	PasswordAuthFlow,
	{
		pill: string;
		title: string;
		subtitle: string;
		submitLabel: string;
		submittingLabel: string;
		alternatePrompt: string;
		alternateActionLabel: string;
		alternateTo: "/sign-in" | "/sign-up";
		defaultTo: AuthCompletionTarget;
		failureLogMessage: string;
	}
>;

const errorTint = mixColor(solenneColors.typeDeadline, 0.08);
const errorBorder = mixColor(solenneColors.typeDeadline, 0.2);
const infoTint = mixColor(solenneColors.sage, 0.1);
const infoBorder = mixColor(solenneColors.sage, 0.25);

export const PasswordAuthScreen = ({ flow }: PasswordAuthScreenProps) => {
	const copy = authCopy[flow];
	const router = useRouter();
	const searchParams = useLocalSearchParams();
	const redirectState = useMemo(
		() => readAuthRedirectState(searchParams),
		[searchParams]
	);
	const { isAuthenticated } = useConvexAuth();
	const { signIn } = useAuthActions();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [waitingForSession, setWaitingForSession] = useState(false);

	const trimmedEmail = email.trim();
	const submitting = loading || waitingForSession;
	const completionHref = useMemo(
		() => getAuthCompletionHref(copy.defaultTo, redirectState),
		[copy.defaultTo, redirectState]
	);

	useEffect(() => {
		if (!waitingForSession || !isAuthenticated) return;
		router.replace(completionHref);
	}, [completionHref, isAuthenticated, router, waitingForSession]);

	if (isAuthenticated && !waitingForSession) {
		return <Redirect href={completionHref} />;
	}

	const handleSubmit = async () => {
		if (submitting) return;
		setError(null);
		setInfo(null);

		if (trimmedEmail.length === 0 || password.length === 0) {
			setError("Enter your email and password.");
			return;
		}

		setLoading(true);
		try {
			const result = await signIn("password", {
				email: trimmedEmail,
				password,
				flow,
				redirectTo: buildEmailVerificationRedirectTo({
					defaultTo: copy.defaultTo,
					email: trimmedEmail,
					redirectState
				})
			});

			if (!result.signingIn) {
				setInfo(
					flow === "signIn"
						? "Check your email to verify your address before signing in."
						: "Account created. Check your email to verify your address and finish signing in."
				);
				return;
			}

			setWaitingForSession(true);
		} catch (err) {
			const message =
				flow === "signIn"
					? getSignInErrorMessage(err)
					: getSignUpErrorMessage(err);
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError(message);
			console.warn(copy.failureLogMessage, { message, rawMessage });
		} finally {
			setLoading(false);
		}
	};

	const handleResendVerification = async () => {
		if (trimmedEmail.length === 0) {
			setError("Enter your email before requesting a new verification link.");
			return;
		}

		setError(null);
		setInfo(null);
		setLoading(true);
		try {
			await signIn("password", {
				email: trimmedEmail,
				flow: "email-verification",
				redirectTo: buildEmailVerificationRedirectTo({
					defaultTo: copy.defaultTo,
					email: trimmedEmail,
					redirectState
				})
			});
			setInfo("Verification email sent. Check your inbox for a fresh link.");
		} catch (err) {
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError("We couldn't resend the verification email right now.");
			console.warn("Resend verification failed", { rawMessage });
		} finally {
			setLoading(false);
		}
	};

	return (
		<KeyboardAvoidingView
			behavior={Platform.OS === "ios" ? "padding" : undefined}
			className="bg-cream flex-1"
		>
			<ScreenScaffold>
				<View className="items-center flex-row gap-2 pt-8">
					<View className="items-center bg-sage rounded-full h-[28px] justify-center w-[28px]">
						<Text className="text-surface font-display text-[16px] leading-[20px]">S</Text>
					</View>
					<Text className="text-espresso font-display text-[20px]">Solenne</Text>
				</View>

				<View className="items-center gap-3 pt-3">
					<View className="items-center bg-sage-light rounded-full flex-row gap-2 px-3 py-1">
						<View className="bg-sage rounded-full h-[6px] w-[6px]" />
						<Text className="text-sage-dark font-body-medium text-[12px]">{copy.pill}</Text>
					</View>
					<Text className="text-espresso font-display text-[34px] leading-[40px] max-w-[340px] text-center">
						{copy.title}
					</Text>
					<Text className="text-espresso-50 font-body text-[16px] leading-[24px] max-w-[360px] text-center">
						{copy.subtitle}
					</Text>
				</View>

				<Card padding="lg" className="gap-4">
					<View className="gap-2">
						<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase">Email</Text>
						<View className="relative">
							<Ionicons
								name="mail-outline"
								size={18}
								color={solenneColors.espresso50}
								style={styles.inputIcon}
							/>
							<Input
								autoCapitalize="none"
								autoComplete="email"
								autoCorrect={false}
								inputMode="email"
								keyboardType="email-address"
								onChangeText={setEmail}
								placeholder="you@example.com"
								returnKeyType="next"
								style={styles.iconInput}
								textContentType="emailAddress"
								value={email}
							/>
						</View>
					</View>

					<View className="gap-2">
						<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase">Password</Text>
						<View className="relative">
							<Ionicons
								name="lock-closed-outline"
								size={18}
								color={solenneColors.espresso50}
								style={styles.inputIcon}
							/>
							<Input
								autoCapitalize="none"
								autoComplete={flow === "signIn" ? "current-password" : "new-password"}
								onChangeText={setPassword}
								placeholder="Enter your password"
								returnKeyType="done"
								secureTextEntry={!showPassword}
								style={styles.passwordInput}
								textContentType={flow === "signIn" ? "password" : "newPassword"}
								value={password}
								onSubmitEditing={() => {
									void handleSubmit();
								}}
							/>
							<Pressable
								accessibilityLabel={showPassword ? "Hide password" : "Show password"}
								accessibilityRole="button"
								hitSlop={8}
								onPress={() => setShowPassword((visible) => !visible)}
								className="items-center h-[44px] justify-center absolute right-[2px] top-[2px] w-[44px]"
							>
								<Ionicons
									name={showPassword ? "eye-off-outline" : "eye-outline"}
									size={20}
									color={solenneColors.espresso50}
								/>
							</Pressable>
						</View>
					</View>

					{error ? (
						<View
							accessibilityRole="alert"
							style={{ backgroundColor: errorTint, borderColor: errorBorder }}
							className="rounded-lg border px-4 py-3"
						>
							<Text className="font-body text-[14px] leading-[20px]" style={{ color: solenneColors.typeDeadline }}>
								{error}
							</Text>
						</View>
					) : null}

					{info ? (
						<View
							style={{ backgroundColor: infoTint, borderColor: infoBorder }}
							className="rounded-lg border gap-2 px-4 py-3"
						>
							<View className="items-start flex-row gap-2">
								<Ionicons
									name="mail-open-outline"
									size={18}
									color={solenneColors.sage}
								/>
								<Text accessibilityLiveRegion="polite" className="text-espresso flex-1 font-body text-[14px] leading-[21px]">
									{info}
								</Text>
							</View>
							<Pressable
								accessibilityRole="button"
								disabled={submitting || trimmedEmail.length === 0}
								onPress={() => {
									void handleResendVerification();
								}}
								className="self-start pl-[26px] py-1"
							>
								<Text className="text-espresso font-body-medium text-[13px] underline">Resend email</Text>
							</Pressable>
						</View>
					) : null}

					<Button
						accessibilityLabel={copy.submitLabel}
						isLoading={submitting}
						onPress={() => {
							void handleSubmit();
						}}
						size="lg"
						trailingIcon={
							<Ionicons name="arrow-forward" size={18} color={solenneColors.surface} />
						}
					>
						{submitting ? copy.submittingLabel : copy.submitLabel}
					</Button>

					<View
						className="items-center flex-row justify-center pt-4"
						style={{ borderTopColor: solenneColors.oat, borderTopWidth: StyleSheet.hairlineWidth }}
					>
						<Text className="text-espresso-75 font-body text-[14px]">{copy.alternatePrompt} </Text>
						<Link
							asChild
							href={getAlternateAuthHref(copy.alternateTo, redirectState)}
						>
							<Pressable accessibilityRole="link">
								<Text className="text-sage font-body-bold text-[14px]">{copy.alternateActionLabel}</Text>
							</Pressable>
						</Link>
					</View>
				</Card>

				<Text className="text-espresso-50 font-body text-[12px] leading-[18px] px-4 text-center">
					By continuing, you agree to Solenne's Terms and Privacy Policy.
				</Text>
			</ScreenScaffold>
		</KeyboardAvoidingView>
	);
};

const styles = StyleSheet.create({
	inputIcon: {
		left: 14,
		position: "absolute",
		top: 15,
		zIndex: 1
	},
	iconInput: {
		paddingLeft: 42
	},
	passwordInput: {
		paddingLeft: 42,
		paddingRight: 44
	}
});
