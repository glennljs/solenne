import { useAuthActions } from "@convex-dev/auth/react";
import { Ionicons } from "@expo/vector-icons";
import { useConvexAuth } from "convex/react";
import { Link, Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
	buildPasswordResetRedirectTo,
	getAlternateAuthHref,
	getAuthCompletionHref,
	readPasswordResetRedirectState,
} from "@/auth/authRedirects";
import { BrandMark, Button, Card, Input } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import {
	EmailVerificationCodeInput,
	VERIFICATION_CODE_LENGTH,
} from "./EmailVerificationCodeInput";

const RESEND_COOLDOWN_SECONDS = 60;

export const PasswordResetScreen = () => {
	const searchParams = useLocalSearchParams();
	const router = useRouter();
	const { isAuthenticated } = useConvexAuth();
	const { signIn } = useAuthActions();
	const resetState = useMemo(
		() => readPasswordResetRedirectState(searchParams),
		[searchParams],
	);
	const completionHref = useMemo(
		() => getAuthCompletionHref("/inbox", resetState),
		[resetState],
	);
	const [email, setEmail] = useState(resetState.email ?? "");
	const [requestedEmail, setRequestedEmail] = useState(
		resetState.code && resetState.email ? resetState.email : null,
	);
	const [code, setCode] = useState(resetState.code?.replace(/\D+/g, "") ?? "");
	const [newPassword, setNewPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const [showPasswords, setShowPasswords] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [waitingForSession, setWaitingForSession] = useState(false);
	const [cooldownUntil, setCooldownUntil] = useState(0);
	const [now, setNow] = useState(Date.now());

	useEffect(() => {
		if (!waitingForSession || !isAuthenticated) return;
		router.replace(completionHref);
	}, [completionHref, isAuthenticated, router, waitingForSession]);

	useEffect(() => {
		if (cooldownUntil <= Date.now()) return;
		const interval = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(interval);
	}, [cooldownUntil]);

	if (isAuthenticated && !waitingForSession) {
		return <Redirect href={completionHref} />;
	}

	const trimmedEmail = email.trim();
	const isCompleting = requestedEmail !== null;
	const cooldownSeconds = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
	const canComplete =
		code.length === VERIFICATION_CODE_LENGTH &&
		newPassword.length >= 8 &&
		confirmation.length >= 8;

	const requestReset = async (source: "initial" | "resend") => {
		const targetEmail = (requestedEmail ?? trimmedEmail).trim();
		if (!targetEmail) {
			setError("Enter the email you use for Solenne.");
			return;
		}
		setError(null);
		setLoading(true);
		try {
			await signIn("password", {
				email: targetEmail,
				flow: "reset",
				redirectTo: buildPasswordResetRedirectTo({
					email: targetEmail,
					redirectState: resetState,
				}),
			});
		} catch {
			// Keep valid, unknown, and OAuth-only accounts indistinguishable.
		}
		setRequestedEmail(targetEmail);
		setCode("");
		setCooldownUntil(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
		setNow(Date.now());
		trackEvent("password_recovery_requested", { surface: "mobile", source });
		setLoading(false);
	};

	const completeReset = async () => {
		if (!requestedEmail || code.length !== VERIFICATION_CODE_LENGTH) {
			setError(
				`Enter the ${VERIFICATION_CODE_LENGTH}-digit code from your email.`,
			);
			return;
		}
		if (newPassword.length < 8) {
			setError("Use a password with at least 8 characters.");
			return;
		}
		if (newPassword !== confirmation) {
			setError("The new passwords do not match.");
			return;
		}
		setError(null);
		setLoading(true);
		try {
			const result = await signIn("password", {
				email: requestedEmail,
				code,
				newPassword,
				flow: "reset-verification",
			});
			if (!result.signingIn) throw new Error("Could not verify code");
			trackEvent("password_recovery_completed", {
				surface: "mobile",
				destination:
					resetState.postAuth === "onboarding" ? "onboarding" : "inbox",
			});
			setWaitingForSession(true);
		} catch (caught) {
			const message = caught instanceof Error ? caught.message : "";
			setError(
				message.includes("TooManyFailedAttempts") || message.includes("rate")
					? "Too many attempts. Wait a few minutes, then request a new code."
					: "That code is invalid or has expired. Request a fresh code and try again.",
			);
			setCode("");
			trackEvent("password_recovery_failed", {
				surface: "mobile",
				stage: "verification",
			});
		} finally {
			setLoading(false);
		}
	};

	const busy = loading || waitingForSession;
	const genericMessage = requestedEmail
		? `If an email and password account exists for ${requestedEmail}, a ${VERIFICATION_CODE_LENGTH}-digit code is on its way.`
		: "We’ll email you a secure code and link. Apple or Google accounts should continue with their original sign-in method.";

	return (
		<ScreenScaffold avoidKeyboard>
			<View className="items-center flex-row gap-2 pt-8">
				<BrandMark size={28} />
				<Text className="text-espresso font-display text-[20px]">Solenne</Text>
			</View>

			<View className="items-center gap-3 pt-3">
				<View className="items-center bg-sage-light rounded-2xl h-[44px] justify-center w-[44px]">
					<Ionicons
						name={isCompleting ? "key-outline" : "mail-outline"}
						size={21}
						color={solenneColors.sageDark}
					/>
				</View>
				<Text className="text-espresso font-display text-[32px] leading-[38px] text-center">
					{isCompleting ? "Choose a new password" : "Reset your password"}
				</Text>
				<Text className="text-espresso-50 font-body text-[15px] leading-[22px] max-w-[360px] text-center">
					{genericMessage}
				</Text>
			</View>

			<Card padding="lg" className="gap-5">
				{isCompleting ? (
					<>
						<EmailVerificationCodeInput
							ariaLabel="Password reset code"
							autoFocus={!resetState.code}
							disabled={busy}
							hasError={Boolean(error)}
							onChange={(next) => {
								setCode(next);
								if (error) setError(null);
							}}
							value={code}
						/>
						<View className="gap-2">
							<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase">
								New password
							</Text>
							<Input
								autoCapitalize="none"
								autoComplete="new-password"
								onChangeText={setNewPassword}
								placeholder="At least 8 characters"
								secureTextEntry={!showPasswords}
								textContentType="newPassword"
								value={newPassword}
							/>
						</View>
						<View className="gap-2">
							<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase">
								Confirm new password
							</Text>
							<Input
								autoCapitalize="none"
								autoComplete="new-password"
								onChangeText={setConfirmation}
								placeholder="Enter it again"
								secureTextEntry={!showPasswords}
								textContentType="newPassword"
								value={confirmation}
							/>
						</View>
						<Pressable
							accessibilityRole="button"
							onPress={() => setShowPasswords((visible) => !visible)}
							className="items-center self-start flex-row gap-2"
						>
							<Ionicons
								name={showPasswords ? "eye-off-outline" : "eye-outline"}
								size={16}
								color={solenneColors.espresso50}
							/>
							<Text className="text-espresso-50 font-body-medium text-[12px]">
								{showPasswords ? "Hide passwords" : "Show passwords"}
							</Text>
						</Pressable>
						{error ? (
							<View
								className="rounded-lg border px-4 py-3"
								style={{
									backgroundColor: mixColor(solenneColors.typeDeadline, 0.08),
									borderColor: mixColor(solenneColors.typeDeadline, 0.25),
								}}
							>
								<Text
									accessibilityLiveRegion="polite"
									className="font-body text-[14px] leading-[21px]"
									style={{ color: solenneColors.typeDeadline }}
								>
									{error}
								</Text>
							</View>
						) : null}
						<Button
							disabled={!canComplete || busy}
							isLoading={busy}
							onPress={() => void completeReset()}
							size="lg"
						>
							{waitingForSession ? "Signing in" : "Update password"}
						</Button>
						<View className="items-center flex-row justify-between">
							<Text className="text-espresso-50 font-body text-[12px]">
								Didn’t get a code?
							</Text>
							<Pressable
								accessibilityRole="button"
								disabled={busy || cooldownSeconds > 0}
								onPress={() => void requestReset("resend")}
							>
								<Text className="text-sage font-body-bold text-[12px]">
									{cooldownSeconds > 0
										? `Resend in ${cooldownSeconds}s`
										: "Resend code"}
								</Text>
							</Pressable>
						</View>
					</>
				) : (
					<>
						<View className="gap-2">
							<Text className="text-espresso-75 font-mono-medium text-[11px] uppercase">
								Email
							</Text>
							<Input
								autoCapitalize="none"
								autoComplete="email"
								autoCorrect={false}
								inputMode="email"
								keyboardType="email-address"
								onChangeText={setEmail}
								placeholder="you@example.com"
								textContentType="emailAddress"
								value={email}
							/>
						</View>
						{error ? (
							<Text
								accessibilityLiveRegion="polite"
								className="font-body text-[14px] leading-[21px]"
								style={{ color: solenneColors.typeDeadline }}
							>
								{error}
							</Text>
						) : null}
						<Button
							disabled={!trimmedEmail || busy}
							isLoading={busy}
							onPress={() => void requestReset("initial")}
							size="lg"
						>
							Send reset code
						</Button>
					</>
				)}

				<Link
					asChild
					href={getAlternateAuthHref("/sign-in", resetState)}
					replace
				>
					<Pressable accessibilityRole="link" className="items-center pt-2">
						<Text className="text-sage font-body-bold text-[14px]">
							Back to sign in
						</Text>
					</Pressable>
				</Link>
			</Card>
		</ScreenScaffold>
	);
};
