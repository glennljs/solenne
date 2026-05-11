import { useAuthActions } from "@convex-dev/auth/react";
import { Ionicons } from "@expo/vector-icons";
import { useConvexAuth } from "convex/react";
import { Link, Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import {
	buildEmailVerificationRedirectTo,
	getAlternateAuthHref,
	getAuthCompletionHref,
	readEmailVerificationRedirectState
} from "@/auth/authRedirects";
import { Button, Card } from "@/design/primitives";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";
import { ScreenScaffold } from "@/screens/ScreenScaffold";
import {
	EmailVerificationStatusBadge,
	type EmailVerificationStatus
} from "./EmailVerificationStatusBadge";

export const EmailVerificationScreen = () => {
	const searchParams = useLocalSearchParams();
	const router = useRouter();
	const { signIn } = useAuthActions();
	const { isAuthenticated } = useConvexAuth();
	const verificationStartedRef = useRef(false);
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);
	const [resending, setResending] = useState(false);
	const [waitingForSession, setWaitingForSession] = useState(false);

	const verificationState = useMemo(
		() => readEmailVerificationRedirectState(searchParams),
		[searchParams]
	);
	const completionHref = useMemo(
		() => getAuthCompletionHref(verificationState.next, verificationState),
		[verificationState]
	);
	const hasCredentials = Boolean(
		verificationState.code && verificationState.email
	);
	const fallbackHref = getAlternateAuthHref(
		verificationState.next === "/onboarding" ? "/sign-up" : "/sign-in",
		verificationState
	);
	const fallbackLabel =
		verificationState.next === "/onboarding" ? "sign up" : "sign in";

	useEffect(() => {
		if (!waitingForSession || !isAuthenticated) return;
		router.replace(completionHref);
	}, [completionHref, isAuthenticated, router, waitingForSession]);

	useEffect(() => {
		if (verificationStartedRef.current || isAuthenticated || !hasCredentials) {
			return;
		}

		const code = verificationState.code;
		const email = verificationState.email;
		if (!code || !email) return;

		verificationStartedRef.current = true;
		void signIn("password", {
			code,
			email,
			flow: "email-verification"
		})
			.then((result) => {
				if (!result.signingIn) {
					trackEvent("email_verification_failed", {
						source: "verify_email_route"
					});
					setError(
						"This verification link is invalid or expired. Request a new one below."
					);
					return;
				}

				trackEvent("email_verification_completed", {
					destination:
						verificationState.next === "/onboarding" ? "onboarding" : "inbox"
				});
				trackEvent("user_signed_in", { method: "email_verification" });
				setWaitingForSession(true);
			})
			.catch((err) => {
				const rawMessage = err instanceof Error ? err.message : String(err ?? "");
				setError(
					"This verification link is invalid or expired. Request a new one below."
				);
				trackEvent("email_verification_failed", {
					source: "verify_email_route"
				});
				trackEvent("auth_failed", {
					flow: "email_verification",
					source: "verify_email_route"
				});
				log.warn("Email verification failed", { rawMessage });
			});
	}, [
		hasCredentials,
		isAuthenticated,
		signIn,
		verificationState.code,
		verificationState.email,
		verificationState.next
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
		try {
			await signIn("password", {
				email: verificationState.email,
				flow: "email-verification",
				redirectTo: buildEmailVerificationRedirectTo({
					defaultTo: verificationState.next,
					email: verificationState.email,
					redirectState: verificationState
				})
			});
			trackEvent("verification_email_resent", {
				source: "verify_email_route"
			});
			setInfo("Verification email sent. Check your inbox for a fresh link.");
		} catch (err) {
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError("We couldn't resend the verification email right now.");
			trackEvent("auth_failed", {
				flow: "verification_resend",
				source: "verify_email_route"
			});
			log.warn("Resend verification from route failed", { rawMessage });
		} finally {
			setResending(false);
		}
	};

	const status: EmailVerificationStatus = waitingForSession
		? "success"
		: error || !hasCredentials
			? "error"
			: "verifying";
	const title =
		status === "success"
			? "Email verified"
			: status === "verifying"
				? "Verifying your email"
				: hasCredentials
					? "We couldn't verify this link"
					: "This verification link is incomplete";
	const body =
		status === "success"
			? "Signing you in now."
			: status === "verifying"
				? "This only takes a second."
				: error ??
					"The link is missing the details we need. Request a fresh verification email below.";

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

				{info ? (
					<View
						className="rounded-lg border px-4 py-3"
						style={{
							backgroundColor: mixColor(solenneColors.sage, 0.1),
							borderColor: mixColor(solenneColors.sage, 0.25)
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

				{status === "error" ? (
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
						<Link asChild href={fallbackHref}>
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
