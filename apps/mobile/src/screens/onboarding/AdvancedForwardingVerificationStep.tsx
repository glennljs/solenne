import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import type {
	GmailVerification,
	VerificationState,
} from "./AdvancedForwardingTypes";
import { CopyInline } from "./CopyInline";
import { ForwardingAddressCard } from "./ForwardingAddressCard";

type AdvancedForwardingVerificationStepProps = {
	forwardingAddress: string;
	gmailVerification: GmailVerification;
	verificationState: VerificationState;
	saving: boolean;
	errorMessage: string;
	onCheckVerification: () => void;
	onConfirmLink: () => void;
	onMarkVerified: () => void;
	onRetry: () => void;
	onSkip: () => void;
	onSwitchToSimple: () => void;
};

const errorBg = mixColor(solenneColors.typeDeadline, 0.05);
const stepDoneBorder = mixColor(solenneColors.sage, 0.4);

export const AdvancedForwardingVerificationStep = ({
	forwardingAddress,
	gmailVerification,
	verificationState,
	saving,
	errorMessage,
	onCheckVerification,
	onConfirmLink,
	onMarkVerified,
	onRetry,
	onSkip,
	onSwitchToSimple,
}: AdvancedForwardingVerificationStepProps) => {
	const hasConfirmationLink = Boolean(gmailVerification?.confirmationUrl);
	const hasConfirmationCode = Boolean(gmailVerification?.confirmationCode);
	const isVerified = verificationState === "verified";

	return (
		<View
			className="rounded-xl border p-4 mb-4"
			style={{
				backgroundColor: solenneColors.surface,
				borderColor: isVerified ? stepDoneBorder : solenneColors.oat,
			}}
		>
			<View className="flex-row items-center gap-2.5 mb-4">
				<View
					className="h-6 w-6 rounded-full items-center justify-center"
					style={{
						backgroundColor: isVerified
							? solenneColors.sage
							: solenneColors.sageLight,
					}}
				>
					{isVerified ? (
						<Ionicons
							name="checkmark"
							size={14}
							color={solenneColors.surface}
						/>
					) : (
						<Text
							className="font-body-medium text-[11px]"
							style={{ color: solenneColors.sageDark }}
						>
							1
						</Text>
					)}
				</View>
				<Text className="font-display text-[15px] text-espresso flex-1">
					Add forwarding address in Gmail
				</Text>
			</View>

			{!isVerified && (
				<>
					<View className="mb-4">
						<ForwardingAddressCard
							address={forwardingAddress}
							onCopy={() =>
								trackEvent("forwarding_address_copied", {
									kind: "address",
									source: "onboarding_advanced",
								})
							}
						/>
					</View>

					<View className="mb-4">
						<Text className="font-body text-[13px] text-espresso-75 mb-2">
							In Gmail:
						</Text>
						<View className="gap-1.5">
							{[
								"Go to Settings → Forwarding and POP/IMAP",
								"Click Add a forwarding address",
								`Paste ${forwardingAddress}`,
								"Click Next → Proceed → OK",
							].map((step, i) => (
								<View key={step} className="flex-row gap-2">
									<Text className="font-body text-[13px] text-espresso-50">
										{i + 1}.
									</Text>
									<Text className="flex-1 font-body text-[13px] text-espresso-50">
										{step}
									</Text>
								</View>
							))}
						</View>
					</View>

					<Pressable
						accessibilityRole="link"
						onPress={() =>
							void Linking.openURL("https://mail.google.com/mail/u/0/#settings")
						}
						className="flex-row items-center gap-1.5 mb-4"
					>
						<Ionicons
							name="open-outline"
							size={12}
							color={solenneColors.sage}
						/>
						<Text
							className="font-body text-[12px]"
							style={{ color: solenneColors.sage }}
						>
							Open Gmail settings
						</Text>
					</Pressable>
				</>
			)}

			{verificationState === "pending" && (
				<View
					className="border-t pt-3"
					style={{ borderColor: solenneColors.oat }}
				>
					<Text className="font-body text-[13px] text-espresso-50 mb-3">
						After you add the address in Gmail, tap below so we can look for the
						verification.
					</Text>
					<Pressable
						accessibilityRole="button"
						onPress={onCheckVerification}
						className="flex-row items-center gap-2 rounded-lg px-4 py-2.5 self-start"
						style={{ backgroundColor: solenneColors.sage }}
					>
						<Text className="font-body-medium text-[13px] text-white">
							I've added it — check for verification
						</Text>
					</Pressable>
					<Pressable
						accessibilityRole="button"
						onPress={onSkip}
						className="self-start py-2.5 mt-1"
					>
						<Text className="font-body text-[13px] text-espresso-50">
							Skip for now — I'll finish later
						</Text>
					</Pressable>
				</View>
			)}

			{verificationState === "waiting" && (
				<View
					className="border-t pt-3 flex-row items-center gap-3 py-2"
					style={{ borderColor: solenneColors.oat }}
				>
					<ActivityIndicator color={solenneColors.sage} />
					<View>
						<Text className="font-body-medium text-[13px] text-espresso">
							Waiting for Gmail's confirmation…
						</Text>
						<Text className="font-body text-[11px] text-espresso-50 mt-0.5">
							This usually takes a few seconds.
						</Text>
					</View>
				</View>
			)}

			{verificationState === "email-received" && (
				<View
					className="border-t pt-3"
					style={{ borderColor: solenneColors.oat }}
				>
					<View className="flex-row items-start gap-3 mb-4">
						<Ionicons
							name="checkmark-circle-outline"
							size={20}
							color={solenneColors.sage}
							style={{ marginTop: 2 }}
						/>
						<View className="flex-1">
							<Text className="font-body-medium text-[13px] text-espresso">
								Confirmation email found!
							</Text>
							<Text className="font-body text-[11px] text-espresso-50 mt-0.5">
								{hasConfirmationLink
									? "Gmail sent a confirmation link. Open it to verify, then come back here."
									: hasConfirmationCode
										? "Gmail sent a confirmation code. Paste it into Gmail to finish verification."
										: "Finish the confirmation from Gmail's forwarding settings, then come back here."}
							</Text>
						</View>
					</View>

					{hasConfirmationCode && (
						<View
							className="flex-row items-center gap-3 rounded-lg px-4 py-3 mb-4"
							style={{ backgroundColor: solenneColors.oatLight }}
						>
							<Text
								className="flex-1 font-mono text-[13px] text-espresso"
								numberOfLines={1}
							>
								{gmailVerification?.confirmationCode}
							</Text>
							<CopyInline
								text={gmailVerification?.confirmationCode ?? ""}
								onCopy={() =>
									trackEvent("forwarding_address_copied", {
										kind: "confirmation_code",
										source: "onboarding_advanced",
									})
								}
							/>
						</View>
					)}

					<View className="flex-row flex-wrap gap-2">
						{hasConfirmationLink && (
							<Pressable
								accessibilityRole="button"
								onPress={onConfirmLink}
								className="flex-row items-center gap-2 rounded-lg px-4 py-2.5"
								style={{ backgroundColor: solenneColors.sage }}
							>
								{saving ? (
									<ActivityIndicator
										color={solenneColors.surface}
										size="small"
									/>
								) : (
									<Ionicons
										name="open-outline"
										size={16}
										color={solenneColors.surface}
									/>
								)}
								<Text className="font-body-medium text-[13px] text-white">
									{saving ? "Verifying…" : "Open confirmation link"}
								</Text>
							</Pressable>
						)}

						{!hasConfirmationLink && (
							<Pressable
								accessibilityRole="link"
								onPress={() =>
									void Linking.openURL(
										"https://mail.google.com/mail/u/0/#settings",
									)
								}
								className="flex-row items-center gap-2 rounded-lg border px-4 py-2.5"
								style={{ borderColor: solenneColors.oat }}
							>
								<Ionicons
									name="open-outline"
									size={16}
									color={solenneColors.sage}
								/>
								<Text
									className="font-body-medium text-[13px]"
									style={{ color: solenneColors.sage }}
								>
									Open Gmail settings
								</Text>
							</Pressable>
						)}

						<Pressable
							accessibilityRole="button"
							onPress={onMarkVerified}
							className="flex-row items-center gap-2 rounded-lg border px-4 py-2.5"
							style={{ borderColor: solenneColors.oat }}
						>
							<Text className="font-body-medium text-[13px] text-espresso">
								I've confirmed it in Gmail
							</Text>
						</Pressable>
					</View>
				</View>
			)}

			{isVerified && (
				<View className="flex-row items-center gap-2">
					<Ionicons
						name="checkmark-circle-outline"
						size={16}
						color={solenneColors.sage}
					/>
					<Text
						className="font-body-medium text-[13px]"
						style={{ color: solenneColors.sage }}
					>
						Forwarding verified — Gmail is connected to Solenne.
					</Text>
				</View>
			)}

			{verificationState === "error" && (
				<View
					className="border-t pt-3"
					style={{ borderColor: solenneColors.oat }}
				>
					<View
						className="flex-row items-start gap-3 rounded-lg p-3 mb-4"
						style={{ backgroundColor: errorBg }}
					>
						<Ionicons
							name="alert-circle-outline"
							size={20}
							color={solenneColors.typeDeadline}
							style={{ marginTop: 2 }}
						/>
						<View className="flex-1">
							<Text
								className="font-body-medium text-[13px]"
								style={{ color: solenneColors.typeDeadline }}
							>
								Verification not found
							</Text>
							<Text className="font-body text-[11px] text-espresso-50 mt-1">
								{errorMessage}
							</Text>
						</View>
					</View>
					<View className="flex-row gap-2">
						<Pressable
							accessibilityRole="button"
							onPress={onRetry}
							className="flex-row items-center gap-2 rounded-lg px-4 py-2.5"
							style={{ backgroundColor: solenneColors.sage }}
						>
							<Text className="font-body-medium text-[13px] text-white">
								Try again
							</Text>
						</Pressable>
						<Pressable
							accessibilityRole="button"
							onPress={onSwitchToSimple}
							className="flex-row items-center gap-2 rounded-lg border px-4 py-2.5"
							style={{ borderColor: solenneColors.oat }}
						>
							<Text className="font-body text-[13px] text-espresso-50">
								Use simple forwarding
							</Text>
						</Pressable>
					</View>
				</View>
			)}
		</View>
	);
};
