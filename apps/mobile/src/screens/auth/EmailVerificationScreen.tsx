import { useAuthActions } from "@convex-dev/auth/react";
import { Ionicons } from "@expo/vector-icons";
import { useConvexAuth } from "convex/react";
import { Link, Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
	buildEmailVerificationRedirectTo,
	getAlternateAuthHref,
	getAuthCompletionHref,
	readEmailVerificationRedirectState,
} from "@/auth/authRedirects";
import { Button, Card } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import {
	EmailVerificationCodeInput,
	VERIFICATION_CODE_LENGTH,
} from "./EmailVerificationCodeInput";
import {
	type EmailVerificationStatus,
	EmailVerificationStatusBadge,
} from "./EmailVerificationStatusBadge";

export const EmailVerificationScreen = () => {
	const searchParams = useLocalSearchParams();
	const router = useRouter();
	const { signIn } = useAuthActions();
	const { isAuthenticated } = useConvexAuth();
	const linkVerificationStartedRef = useRef(false);
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);
	const [resending, setResending] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [waitingForSession, setWaitingForSession] = useState(false);
	const [code, setCode] = useState("");

	const verificationState = useMemo(
		() => readEmailVerificationRedirectState(searchParams),
		[searchParams],
	);
	const completionHref = useMemo(
		() => getAuthCompletionHref(verificationState.next, verificationState),
		[verificationState],
	);
	const hasLinkCredentials = Boolean(
		verificationState.code && verificationState.email,
	);
	const hasEmail = Boolean(verificationState.email);
	const fallbackHref = getAlternateAuthHref(
		verificationState.next === "/onboarding" ? "/sign-up" : "/sign-in",
		verificationState,
	);
	const fallbackLabel =
		verificationState.next === "/onboarding" ? "sign up" : "sign in";

	const runVerification = useCallback(
		async (codeToSubmit: string) => {
			if (!verificationState.email) return;
			setSubmitting(true);
			setError(null);
			try {
				const result = await signIn("password", {
					code: codeToSubmit,
					email: verificationState.email,
					flow: "email-verification",
				});

				if (!result.signingIn) {
					trackEvent("email_verification_failed", {
						source: "verify_email_route",
					});
					setError(
						"That code didn't match. Double-check the email we sent, or request a new one.",
					);
					setCode("");
					return;
				}

				trackEvent("email_verification_completed", {
					destination:
						verificationState.next === "/onboarding" ? "onboarding" : "inbox",
				});
				trackEvent("user_signed_in", { method: "email_verification" });
				setWaitingForSession(true);
			} catch (err) {
				const rawMessage =
					err instanceof Error ? err.message : String(err ?? "");
				setError(
					"That code didn't match. Double-check the email we sent, or request a new one.",
				);
				setCode("");
				trackEvent("email_verification_failed", {
					source: "verify_email_route",
				});
				trackEvent("auth_failed", {
					flow: "email_verification",
					source: "verify_email_route",
				});
				log.warn("Email verification failed", { rawMessage });
			} finally {
				setSubmitting(false);
			}
		},
		[signIn, verificationState.email, verificationState.next],
	);

	useEffect(() => {
		if (!waitingForSession || !isAuthenticated) return;
		router.replace(completionHref);
	}, [completionHref, isAuthenticated, router, waitingForSession]);

	useEffect(() => {
		if (linkVerificationStartedRef.current || isAuthenticated) return;
		if (!verificationState.code || !verificationState.email) return;

		linkVerificationStartedRef.current = true;
		void runVerification(verificationState.code);
	}, [
		isAuthenticated,
		runVerification,
		verificationState.code,
		verificationState.email,
	]);

	if (isAuthenticated && !waitingForSession) {
		return <Redirect href={completionHref} />;
	}

	const handleResend = async () => {
		if (!verificationState.email) {
			setError("This verification link is missing the account email.");
			return;
		}

		setError(null);
		setInfo(null);
		setResending(true);
		setCode("");
		try {
			await signIn("password", {
				email: verificationState.email,
				flow: "email-verification",
				redirectTo: buildEmailVerificationRedirectTo({
					defaultTo: verificationState.next,
					email: verificationState.email,
					redirectState: verificationState,
				}),
			});
			trackEvent("verification_email_resent", {
				source: "verify_email_route",
			});
			setInfo("We sent a fresh code to your inbox. It expires in 15 minutes.");
		} catch (err) {
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError("We couldn't resend the verification email right now.");
			trackEvent("auth_failed", {
				flow: "verification_resend",
				source: "verify_email_route",
			});
			log.warn("Resend verification from route failed", { rawMessage });
		} finally {
			setResending(false);
		}
	};

	const handleManualSubmit = (override?: string) => {
		const submission = (override ?? code).replace(/\D+/g, "");
		if (submission.length !== VERIFICATION_CODE_LENGTH) {
			setError(
				`Enter the ${VERIFICATION_CODE_LENGTH}-digit code from your email.`,
			);
			return;
		}
		void runVerification(submission);
	};

	const status: EmailVerificationStatus = waitingForSession
		? "success"
		: hasLinkCredentials && !error
			? "verifying"
			: hasEmail
				? "awaiting-code"
				: "error";

	const title = waitingForSession
		? "Email verified"
		: hasLinkCredentials
			? "Verifying your email"
			: hasEmail
				? `Enter your ${VERIFICATION_CODE_LENGTH}-digit code`
				: "This verification link is incomplete";

	const body = waitingForSession
		? "Signing you in now."
		: hasLinkCredentials
			? "This only takes a second."
			: hasEmail
				? "We sent a code to the email below. You can also tap the link in the email."
				: "The link is missing the details we need. Request a fresh verification email below.";

	const showCodeForm = !waitingForSession && hasEmail && !hasLinkCredentials;

	return (
		<ScreenScaffold respectSafeArea>
			<View className="items-center flex-row gap-2 pt-4">
				<View className="items-center bg-sage rounded-full h-[28px] justify-center w-[28px]">
					<Text className="text-surface font-display text-[16px] leading-[20px]">
						S
					</Text>
				</View>
				<Text className="text-espresso font-display text-[20px]">Solenne</Text>
			</View>

			<Card padding="lg" className="gap-4">
				<EmailVerificationStatusBadge status={status} />
				<View className="gap-2">
					<Text className="text-espresso font-display text-[30px] leading-[36px]">
						{title}
					</Text>
					<Text className="text-espresso-50 font-body text-[15px] leading-[22px]">
						{body}
					</Text>
					{verificationState.email ? (
						<Text className="text-espresso font-body-medium text-[14px]">
							{verificationState.email}
						</Text>
					) : null}
				</View>

				{showCodeForm ? (
					<View className="gap-4">
						<EmailVerificationCodeInput
							autoFocus
							value={code}
							onChange={(next) => {
								setCode(next);
								if (error) setError(null);
							}}
							onComplete={(complete) => handleManualSubmit(complete)}
							disabled={submitting || resending}
							hasError={Boolean(error)}
						/>
						<Text className="text-espresso-50 font-body text-[12px] leading-[18px]">
							The code expires 15 minutes after it was sent.
						</Text>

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

						{info ? (
							<View
								className="rounded-lg border px-4 py-3"
								style={{
									backgroundColor: mixColor(solenneColors.sage, 0.1),
									borderColor: mixColor(solenneColors.sage, 0.25),
								}}
							>
								<Text
									accessibilityLiveRegion="polite"
									className="text-espresso font-body text-[14px] leading-[21px]"
								>
									{info}
								</Text>
							</View>
						) : null}

						<Button
							disabled={
								submitting ||
								resending ||
								code.replace(/\D+/g, "").length !== VERIFICATION_CODE_LENGTH
							}
							isLoading={submitting}
							onPress={() => handleManualSubmit()}
							size="lg"
						>
							{submitting ? "Verifying" : "Verify email"}
						</Button>

						<View className="items-center flex-row justify-between">
							<Text className="text-espresso-50 font-body text-[13px]">
								Didn't get a code?
							</Text>
							<Pressable
								accessibilityRole="button"
								disabled={resending || submitting}
								onPress={() => void handleResend()}
								hitSlop={8}
							>
								<Text className="text-espresso font-body-medium text-[13px] underline">
									{resending ? "Sending" : "Resend code"}
								</Text>
							</Pressable>
						</View>
					</View>
				) : null}

				{!showCodeForm && info ? (
					<View
						className="rounded-lg border px-4 py-3"
						style={{
							backgroundColor: mixColor(solenneColors.sage, 0.1),
							borderColor: mixColor(solenneColors.sage, 0.25),
						}}
					>
						<Text
							accessibilityLiveRegion="polite"
							className="text-espresso font-body text-[14px] leading-[21px]"
						>
							{info}
						</Text>
					</View>
				) : null}

				{!showCodeForm && !waitingForSession && !hasLinkCredentials ? (
					<View className="gap-3">
						<Button
							disabled={!verificationState.email}
							isLoading={resending}
							onPress={() => {
								void handleResend();
							}}
							trailingIcon={
								<Ionicons
									name="mail-outline"
									size={18}
									color={solenneColors.surface}
								/>
							}
						>
							{resending ? "Sending" : "Resend verification email"}
						</Button>
						<Link asChild replace href={fallbackHref}>
							<Pressable accessibilityRole="link" className="self-start py-2">
								<Text className="text-espresso font-body-medium text-[14px] underline">
									Back to {fallbackLabel}
								</Text>
							</Pressable>
						</Link>
					</View>
				) : null}
			</Card>
		</ScreenScaffold>
	);
};
