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
import { fontFamilies } from "@/design/fonts";
import {
	mixColor,
	solenneColors,
	solenneRadii,
	solenneSpacing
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
			style={styles.keyboardAvoidingView}
		>
			<ScreenScaffold>
				<View style={styles.logoRow}>
					<View style={styles.brandMark}>
						<Text style={styles.brandMarkText}>S</Text>
					</View>
					<Text style={styles.logoText}>Solenne</Text>
				</View>

				<View style={styles.hero}>
					<View style={styles.pill}>
						<View style={styles.pillDot} />
						<Text style={styles.pillText}>{copy.pill}</Text>
					</View>
					<Text style={styles.title}>{copy.title}</Text>
					<Text style={styles.subtitle}>{copy.subtitle}</Text>
				</View>

				<Card padding="lg" style={styles.card}>
					<View style={styles.fieldGroup}>
						<Text style={styles.label}>Email</Text>
						<View style={styles.inputWrap}>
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

					<View style={styles.fieldGroup}>
						<Text style={styles.label}>Password</Text>
						<View style={styles.inputWrap}>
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
								style={styles.passwordToggle}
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
						<View accessibilityRole="alert" style={styles.errorBox}>
							<Text style={styles.errorText}>{error}</Text>
						</View>
					) : null}

					{info ? (
						<View style={styles.infoBox}>
							<View style={styles.infoTextRow}>
								<Ionicons
									name="mail-open-outline"
									size={18}
									color={solenneColors.sage}
								/>
								<Text accessibilityLiveRegion="polite" style={styles.infoText}>
									{info}
								</Text>
							</View>
							<Pressable
								accessibilityRole="button"
								disabled={submitting || trimmedEmail.length === 0}
								onPress={() => {
									void handleResendVerification();
								}}
								style={styles.resendButton}
							>
								<Text style={styles.resendText}>Resend email</Text>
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

					<View style={styles.switchRow}>
						<Text style={styles.switchPrompt}>{copy.alternatePrompt} </Text>
						<Link
							asChild
							href={getAlternateAuthHref(copy.alternateTo, redirectState)}
						>
							<Pressable accessibilityRole="link">
								<Text style={styles.switchLink}>{copy.alternateActionLabel}</Text>
							</Pressable>
						</Link>
					</View>
				</Card>

				<Text style={styles.legal}>
					By continuing, you agree to Solenne's Terms and Privacy Policy.
				</Text>
			</ScreenScaffold>
		</KeyboardAvoidingView>
	);
};

const errorTint = mixColor(solenneColors.typeDeadline, 0.08);
const errorBorder = mixColor(solenneColors.typeDeadline, 0.2);
const infoTint = mixColor(solenneColors.sage, 0.1);
const infoBorder = mixColor(solenneColors.sage, 0.25);

const styles = StyleSheet.create({
	keyboardAvoidingView: {
		backgroundColor: solenneColors.cream,
		flex: 1
	},
	logoRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingTop: solenneSpacing[8]
	},
	brandMark: {
		alignItems: "center",
		backgroundColor: solenneColors.sage,
		borderRadius: solenneRadii.full,
		height: 28,
		justifyContent: "center",
		width: 28
	},
	brandMarkText: {
		color: solenneColors.surface,
		fontFamily: fontFamilies.displayBold,
		fontSize: 16,
		lineHeight: 20
	},
	logoText: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 20
	},
	hero: {
		alignItems: "center",
		gap: solenneSpacing[3],
		paddingTop: solenneSpacing[3]
	},
	pill: {
		alignItems: "center",
		backgroundColor: solenneColors.sageLight,
		borderRadius: solenneRadii.full,
		flexDirection: "row",
		gap: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[3],
		paddingVertical: solenneSpacing[1]
	},
	pillDot: {
		backgroundColor: solenneColors.sage,
		borderRadius: solenneRadii.full,
		height: 6,
		width: 6
	},
	pillText: {
		color: solenneColors.sageDark,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 12
	},
	title: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 34,
		lineHeight: 40,
		maxWidth: 340,
		textAlign: "center"
	},
	subtitle: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 16,
		lineHeight: 24,
		maxWidth: 360,
		textAlign: "center"
	},
	card: {
		gap: solenneSpacing[4]
	},
	fieldGroup: {
		gap: solenneSpacing[2]
	},
	label: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.monoMedium,
		fontSize: 11,
		textTransform: "uppercase"
	},
	inputWrap: {
		position: "relative"
	},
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
	},
	passwordToggle: {
		alignItems: "center",
		height: 44,
		justifyContent: "center",
		position: "absolute",
		right: 2,
		top: 2,
		width: 44
	},
	errorBox: {
		backgroundColor: errorTint,
		borderColor: errorBorder,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[3]
	},
	errorText: {
		color: solenneColors.typeDeadline,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 14,
		lineHeight: 20
	},
	infoBox: {
		backgroundColor: infoTint,
		borderColor: infoBorder,
		borderRadius: solenneRadii.lg,
		borderWidth: 1,
		gap: solenneSpacing[2],
		paddingHorizontal: solenneSpacing[4],
		paddingVertical: solenneSpacing[3]
	},
	infoTextRow: {
		alignItems: "flex-start",
		flexDirection: "row",
		gap: solenneSpacing[2]
	},
	infoText: {
		color: solenneColors.espresso,
		flex: 1,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 14,
		lineHeight: 21
	},
	resendButton: {
		alignSelf: "flex-start",
		paddingLeft: 26,
		paddingVertical: solenneSpacing[1]
	},
	resendText: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.bodyMedium,
		fontSize: 13,
		textDecorationLine: "underline"
	},
	switchRow: {
		alignItems: "center",
		borderTopColor: solenneColors.oat,
		borderTopWidth: StyleSheet.hairlineWidth,
		flexDirection: "row",
		justifyContent: "center",
		paddingTop: solenneSpacing[4]
	},
	switchPrompt: {
		color: solenneColors.espresso75,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 14
	},
	switchLink: {
		color: solenneColors.sage,
		fontFamily: fontFamilies.bodyBold,
		fontSize: 14
	},
	legal: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 18,
		paddingHorizontal: solenneSpacing[4],
		textAlign: "center"
	}
});
