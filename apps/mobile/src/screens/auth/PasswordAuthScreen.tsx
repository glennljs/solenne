import { useAuthActions } from "@convex-dev/auth/react";
import { Ionicons } from "@expo/vector-icons";
import { useConvexAuth } from "convex/react";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Linking from "expo-linking";
import { Link, Redirect, useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import {
	getAppleAuthErrorMessage,
	getGoogleAuthErrorMessage,
	getSignInErrorMessage,
	getSignUpErrorMessage,
} from "@/auth/authErrors";
import {
	type AuthCompletionTarget,
	buildEmailVerificationRedirectTo,
	getAlternateAuthHref,
	getAuthCompletionHref,
	readAuthRedirectState,
} from "@/auth/authRedirects";
import {
	Button,
	Card,
	Input,
	KeyboardAvoidingContainer,
} from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { getMobileEnv } from "@/env";
import { trackEvent } from "@/lib/analytics";
import {
	MARKETING_PRIVACY_URL,
	MARKETING_TERMS_URL,
	openExternalUrl,
} from "@/lib/externalLinks";
import { log } from "@/lib/logger";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import { AppleAuthButton } from "./AppleAuthButton";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { PasswordAuthMessages } from "./PasswordAuthMessages";

type PasswordAuthFlow = "signIn" | "signUp";
type OAuthProvider = "apple" | "google";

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
		failureLogMessage: "Sign in failed",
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
		failureLogMessage: "Sign up failed",
	},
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

type NativeOAuthSignIn = (
	provider: string | undefined,
	params: { code: string },
) => Promise<{ signingIn: boolean; redirect?: URL }>;

type AppleNativeSignIn = (
	provider: "apple-native",
	params: {
		idToken: string;
		firstName?: string;
		lastName?: string;
	},
) => Promise<{ signingIn: boolean }>;

const isAppleSignInCanceled = (err: unknown) =>
	typeof err === "object" &&
	err !== null &&
	"code" in err &&
	(err as { code?: string }).code === "ERR_REQUEST_CANCELED";

const errorTint = mixColor(solenneColors.typeDeadline, 0.08);
const errorBorder = mixColor(solenneColors.typeDeadline, 0.2);
const infoTint = mixColor(solenneColors.sage, 0.1);
const infoBorder = mixColor(solenneColors.sage, 0.25);

export const PasswordAuthScreen = ({ flow }: PasswordAuthScreenProps) => {
	const copy = authCopy[flow];
	const env = getMobileEnv();
	const router = useRouter();
	const searchParams = useLocalSearchParams();
	const redirectState = useMemo(
		() => readAuthRedirectState(searchParams),
		[searchParams],
	);
	const { isAuthenticated } = useConvexAuth();
	const { signIn } = useAuthActions();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [appleLoading, setAppleLoading] = useState(false);
	const [googleLoading, setGoogleLoading] = useState(false);
	const [waitingForSession, setWaitingForSession] = useState(false);

	const trimmedEmail = email.trim();
	const submitting =
		loading || appleLoading || googleLoading || waitingForSession;
	const completionHref = useMemo(
		() => getAuthCompletionHref(copy.defaultTo, redirectState),
		[copy.defaultTo, redirectState],
	);
	const authRedirectScheme =
		env.status === "ready" ? env.authRedirectScheme : "solenne";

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
					redirectState,
				}),
			});

			if (!result.signingIn) {
				router.replace({
					pathname: "/verify-email",
					params: {
						email: trimmedEmail,
						next: copy.defaultTo === "/onboarding" ? "onboarding" : "inbox",
						...(redirectState.postAuth
							? { postAuth: redirectState.postAuth }
							: {}),
						...(redirectState.invite ? { invite: redirectState.invite } : {}),
						...(redirectState.inviteStatus
							? { inviteStatus: redirectState.inviteStatus }
							: {}),
					},
				});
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
					redirectState,
				}),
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

	const handleAppleNativeSignIn = async () => {
		if (submitting) return;
		setError(null);
		setInfo(null);
		setAppleLoading(true);
		try {
			trackEvent("apple_auth_started", {
				flow: flow === "signIn" ? "sign_in" : "sign_up",
			});
			const credential = await AppleAuthentication.signInAsync({
				requestedScopes: [
					AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
					AppleAuthentication.AppleAuthenticationScope.EMAIL,
				],
			});
			if (!credential.identityToken) {
				throw new Error("Apple sign-in did not return an identityToken");
			}

			const nativeAppleSignIn = signIn as AppleNativeSignIn;
			const result = await nativeAppleSignIn("apple-native", {
				idToken: credential.identityToken,
				...(credential.fullName?.givenName
					? { firstName: credential.fullName.givenName }
					: {}),
				...(credential.fullName?.familyName
					? { lastName: credential.fullName.familyName }
					: {}),
			});

			if (!result.signingIn) {
				throw new Error("Apple sign-in did not create a session");
			}

			trackEvent(flow === "signIn" ? "user_signed_in" : "user_signed_up", {
				method: "apple",
			});
			setWaitingForSession(true);
		} catch (err) {
			if (isAppleSignInCanceled(err)) {
				return;
			}
			const message = getAppleAuthErrorMessage(err);
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError(message);
			trackEvent("auth_failed", {
				flow: flow === "signIn" ? "apple_sign_in" : "apple_sign_up",
				source: "password_form",
			});
			log.warn(
				flow === "signIn" ? "Apple sign in failed" : "Apple sign up failed",
				{ message, rawMessage },
			);
		} finally {
			setAppleLoading(false);
		}
	};

	const handleOAuthSignIn = async (provider: OAuthProvider) => {
		if (submitting) return;

		if (provider === "apple" && Platform.OS === "ios") {
			await handleAppleNativeSignIn();
			return;
		}

		setError(null);
		setInfo(null);
		const isApple = provider === "apple";
		const providerLabel = isApple ? "Apple" : "Google";
		const setProviderLoading = isApple ? setAppleLoading : setGoogleLoading;
		setProviderLoading(true);
		try {
			const redirectTo = Linking.createURL("auth-callback", {
				scheme: authRedirectScheme,
				queryParams: {
					next: copy.defaultTo === "/onboarding" ? "onboarding" : "inbox",
					...(redirectState.postAuth
						? { postAuth: redirectState.postAuth }
						: {}),
					...(redirectState.invite ? { invite: redirectState.invite } : {}),
					...(redirectState.inviteStatus
						? { inviteStatus: redirectState.inviteStatus }
						: {}),
				},
			});

			trackEvent(isApple ? "apple_auth_started" : "google_auth_started", {
				flow: flow === "signIn" ? "sign_in" : "sign_up",
			});
			const result = await signIn(provider, { redirectTo });

			if (!result.redirect) {
				if (result.signingIn) {
					setWaitingForSession(true);
				}
				return;
			}

			const authResult = await WebBrowser.openAuthSessionAsync(
				result.redirect.toString(),
				redirectTo,
			);
			if (authResult.type !== "success") {
				return;
			}

			const code = new URL(authResult.url).searchParams.get("code");
			if (!code) {
				throw new Error(
					`${providerLabel} OAuth callback is missing a callback code`,
				);
			}

			const completeOAuthSignIn = signIn as NativeOAuthSignIn;
			const completionResult = await completeOAuthSignIn(undefined, { code });
			if (!completionResult.signingIn) {
				throw new Error(
					`${providerLabel} OAuth callback did not create a session`,
				);
			}

			trackEvent(flow === "signIn" ? "user_signed_in" : "user_signed_up", {
				method: provider,
			});
			setWaitingForSession(true);
		} catch (err) {
			const message = isApple
				? getAppleAuthErrorMessage(err)
				: getGoogleAuthErrorMessage(err);
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError(message);
			trackEvent("auth_failed", {
				flow:
					flow === "signIn"
						? isApple
							? "apple_sign_in"
							: "google_sign_in"
						: isApple
							? "apple_sign_up"
							: "google_sign_up",
				source: "password_form",
			});
			log.warn(
				flow === "signIn"
					? `${providerLabel} sign in failed`
					: `${providerLabel} sign up failed`,
				{
					message,
					rawMessage,
				},
			);
		} finally {
			setProviderLoading(false);
		}
	};

	return (
		<KeyboardAvoidingContainer className="bg-cream flex-1">
			<ScreenScaffold>
				<View className="items-center flex-row gap-2 pt-8">
					<View className="items-center bg-sage rounded-full h-[28px] justify-center w-[28px]">
						<Text className="text-surface font-display text-[16px] leading-[20px]">
							S
						</Text>
					</View>
					<Text className="text-espresso font-display text-[20px]">
						Solenne
					</Text>
				</View>

				<View className="items-center gap-3 pt-3">
					<View className="items-center bg-sage-light rounded-full flex-row gap-2 px-3 py-1">
						<View className="bg-sage rounded-full h-[6px] w-[6px]" />
						<Text className="text-sage-dark font-body-medium text-[12px]">
							{copy.pill}
						</Text>
					</View>
					<Text className="text-espresso font-display text-[34px] leading-[40px] max-w-[340px] text-center">
						{copy.title}
					</Text>
					<Text className="text-espresso-50 font-body text-[16px] leading-[24px] max-w-[360px] text-center">
						{copy.subtitle}
					</Text>
				</View>

				<Card padding="lg" className="gap-5">
					<AppleAuthButton
						disabled={submitting}
						isLoading={appleLoading}
						label="Continue with Apple"
						onPress={() => {
							void handleOAuthSignIn("apple");
						}}
					/>
					<GoogleAuthButton
						disabled={submitting}
						isLoading={googleLoading}
						label="Continue with Google"
						onPress={() => {
							void handleOAuthSignIn("google");
						}}
					/>

					<View className="items-center flex-row gap-3">
						<View
							className="flex-1"
							style={{
								height: StyleSheet.hairlineWidth,
								backgroundColor: solenneColors.oat,
							}}
						/>
						<Text className="text-espresso-50 font-mono-medium text-[11px] uppercase tracking-wider">
							Or with email
						</Text>
						<View
							className="flex-1"
							style={{
								height: StyleSheet.hairlineWidth,
								backgroundColor: solenneColors.oat,
							}}
						/>
					</View>

					<View className="gap-2">
						<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase">
							Email
						</Text>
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
						<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase">
							Password
						</Text>
						<View className="relative">
							<Ionicons
								name="lock-closed-outline"
								size={18}
								color={solenneColors.espresso50}
								style={styles.inputIcon}
							/>
							<Input
								autoCapitalize="none"
								autoComplete={
									flow === "signIn" ? "current-password" : "new-password"
								}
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
								accessibilityLabel={
									showPassword ? "Hide password" : "Show password"
								}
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

					<PasswordAuthMessages
						error={error}
						info={info}
						submitting={submitting}
						canResend={trimmedEmail.length > 0}
						errorTint={errorTint}
						errorBorder={errorBorder}
						infoTint={infoTint}
						infoBorder={infoBorder}
						onResendVerification={() => {
							void handleResendVerification();
						}}
					/>

					<Button
						accessibilityLabel={copy.submitLabel}
						isLoading={submitting}
						onPress={() => {
							void handleSubmit();
						}}
						size="lg"
						trailingIcon={
							<Ionicons
								name="arrow-forward"
								size={18}
								color={solenneColors.surface}
							/>
						}
					>
						{submitting ? copy.submittingLabel : copy.submitLabel}
					</Button>

					<View
						className="items-center flex-row justify-center pt-4"
						style={{
							borderTopColor: solenneColors.oat,
							borderTopWidth: StyleSheet.hairlineWidth,
						}}
					>
						<Text className="text-espresso-75 font-body text-[14px]">
							{copy.alternatePrompt}{" "}
						</Text>
						<Link
							asChild
							replace
							href={getAlternateAuthHref(copy.alternateTo, redirectState)}
						>
							<Pressable accessibilityRole="link">
								<Text className="text-sage font-body-bold text-[14px]">
									{copy.alternateActionLabel}
								</Text>
							</Pressable>
						</Link>
					</View>
				</Card>

				<Text className="text-espresso-50 font-body text-[12px] leading-[18px] px-4 text-center">
					By continuing, you agree to Solenne's{" "}
					<Text
						accessibilityRole="link"
						className="text-sage font-body-bold"
						onPress={() => {
							void openExternalUrl(MARKETING_TERMS_URL);
						}}
					>
						Terms
					</Text>{" "}
					and{" "}
					<Text
						accessibilityRole="link"
						className="text-sage font-body-bold"
						onPress={() => {
							void openExternalUrl(MARKETING_PRIVACY_URL);
						}}
					>
						Privacy Policy
					</Text>
					.
				</Text>
			</ScreenScaffold>
		</KeyboardAvoidingContainer>
	);
};

const styles = StyleSheet.create({
	inputIcon: {
		left: 14,
		position: "absolute",
		top: 15,
		zIndex: 1,
	},
	iconInput: {
		paddingLeft: 42,
	},
	passwordInput: {
		paddingLeft: 42,
		paddingRight: 44,
	},
});
