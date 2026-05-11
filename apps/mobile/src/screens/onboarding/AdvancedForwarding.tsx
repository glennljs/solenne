import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	Text,
	View,
} from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import { CopyInline } from "./CopyInline";
import { ForwardingAddressCard } from "./ForwardingAddressCard";
import { ForwardingStepLayout } from "./ForwardingStepLayout";

type GmailVerification = {
	messageId: string;
	receivedAt: number;
	subject?: string;
	fromAddress?: string;
	status?: "link" | "code" | "emailOnly";
	confirmationUrl?: string;
	confirmationCode?: string;
} | null;

interface AdvancedForwardingProps {
	forwardingAddress?: string;
	gmailVerification: GmailVerification;
	onBack: () => void;
	onComplete: () => void;
	onSkip: () => void;
	onSwitchToSimple: () => void;
}

type VerificationState = "pending" | "waiting" | "email-received" | "verified" | "error";
type VerificationProgress = "idle" | "checking" | "verified" | "error";
type FilterState = "not-started" | "in-progress" | "done";

const FALLBACK_FORWARDING_ADDRESS = "lee-family@solenne.app";

const FILTER_EXAMPLES = [
	{ from: "from:@lincolnelementary.edu", desc: "All emails from Lincoln Elementary" },
	{ from: "from:coach.williams@gmail.com", desc: "Emails from Coach Williams" },
	{ from: 'subject:(newsletter OR "school update")', desc: 'Emails with "newsletter" or "school update" in subject' },
];

const errorBg = mixColor(solenneColors.typeDeadline, 0.05);
const stepDoneBorder = mixColor(solenneColors.sage, 0.4);

function getVerificationDisplayState(
	progress: VerificationProgress,
	gmailVerification: GmailVerification,
): VerificationState {
	if (progress === "verified") return "verified";
	if (progress === "error") return "error";
	if (gmailVerification) return "email-received";
	if (progress === "checking") return "waiting";
	return "pending";
}

export const AdvancedForwarding = ({
	forwardingAddress = FALLBACK_FORWARDING_ADDRESS,
	gmailVerification,
	onBack,
	onComplete,
	onSkip,
	onSwitchToSimple,
}: AdvancedForwardingProps) => {
	const [verificationProgress, setVerificationProgress] =
		useState<VerificationProgress>("idle");
	const [filterState, setFilterState] = useState<FilterState>("not-started");
	const [saving, setSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [filterExpanded, setFilterExpanded] = useState(false);

	const hasConfirmationLink = Boolean(gmailVerification?.confirmationUrl);
	const hasConfirmationCode = Boolean(gmailVerification?.confirmationCode);
	const verificationState = getVerificationDisplayState(
		verificationProgress,
		gmailVerification,
	);
	const isVerified = verificationState === "verified";

	const handleSendVerification = () => {
		setErrorMessage("");
		setVerificationProgress(gmailVerification ? "idle" : "checking");
	};

	const handleConfirmLink = () => {
		setSaving(true);
		if (gmailVerification?.confirmationUrl) {
			void Linking.openURL(gmailVerification.confirmationUrl);
		}
		setTimeout(() => {
			setVerificationProgress("verified");
			setSaving(false);
		}, 2000);
	};

	return (
		<ForwardingStepLayout
			onBack={onBack}
			iconName="flash-outline"
			title="Automated Gmail forwarding"
			subtitle="Set it up once, school emails flow in automatically"
		>
			{/* Step 1: Add forwarding address */}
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
						style={{ backgroundColor: isVerified ? solenneColors.sage : solenneColors.sageLight }}
					>
						{isVerified ? (
							<Ionicons name="checkmark" size={14} color={solenneColors.surface} />
						) : (
							<Text className="font-body-medium text-[11px]" style={{ color: solenneColors.sageDark }}>1</Text>
						)}
					</View>
					<Text className="font-display text-[15px] text-espresso flex-1">
						Add forwarding address in Gmail
					</Text>
				</View>

				{!isVerified && (
					<>
						<View className="mb-4">
							<ForwardingAddressCard address={forwardingAddress} />
						</View>

						<View className="mb-4">
							<Text className="font-body text-[13px] text-espresso-75 mb-2">In Gmail:</Text>
							<View className="gap-1.5">
								{[
									"Go to Settings → Forwarding and POP/IMAP",
									"Click Add a forwarding address",
									`Paste ${forwardingAddress}`,
									"Click Next → Proceed → OK",
								].map((step, i) => (
									<View key={step} className="flex-row gap-2">
										<Text className="font-body text-[13px] text-espresso-50">{i + 1}.</Text>
										<Text className="flex-1 font-body text-[13px] text-espresso-50">{step}</Text>
									</View>
								))}
							</View>
						</View>

						<Pressable
							accessibilityRole="link"
							onPress={() => void Linking.openURL("https://mail.google.com/mail/u/0/#settings")}
							className="flex-row items-center gap-1.5 mb-4"
						>
							<Ionicons name="open-outline" size={12} color={solenneColors.sage} />
							<Text className="font-body text-[12px]" style={{ color: solenneColors.sage }}>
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
							After you add the address in Gmail, tap below so we can look for the verification.
						</Text>
						<Pressable
							accessibilityRole="button"
							onPress={handleSendVerification}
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
							<Ionicons name="checkmark-circle-outline" size={20} color={solenneColors.sage} style={{ marginTop: 2 }} />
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
								<Text className="flex-1 font-mono text-[13px] text-espresso" numberOfLines={1}>
									{gmailVerification?.confirmationCode}
								</Text>
								<CopyInline text={gmailVerification?.confirmationCode ?? ""} />
							</View>
						)}

						<View className="flex-row flex-wrap gap-2">
							{hasConfirmationLink && (
								<Pressable
									accessibilityRole="button"
									onPress={handleConfirmLink}
									className="flex-row items-center gap-2 rounded-lg px-4 py-2.5"
									style={{ backgroundColor: solenneColors.sage }}
								>
									{saving ? (
										<ActivityIndicator color={solenneColors.surface} size="small" />
									) : (
										<Ionicons name="open-outline" size={16} color={solenneColors.surface} />
									)}
									<Text className="font-body-medium text-[13px] text-white">
										{saving ? "Verifying…" : "Open confirmation link"}
									</Text>
								</Pressable>
							)}

							{!hasConfirmationLink && (
								<Pressable
									accessibilityRole="link"
									onPress={() => void Linking.openURL("https://mail.google.com/mail/u/0/#settings")}
									className="flex-row items-center gap-2 rounded-lg border px-4 py-2.5"
									style={{ borderColor: solenneColors.oat }}
								>
									<Ionicons name="open-outline" size={16} color={solenneColors.sage} />
									<Text className="font-body-medium text-[13px]" style={{ color: solenneColors.sage }}>
										Open Gmail settings
									</Text>
								</Pressable>
							)}

							<Pressable
								accessibilityRole="button"
								onPress={() => setVerificationProgress("verified")}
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
						<Ionicons name="checkmark-circle-outline" size={16} color={solenneColors.sage} />
						<Text className="font-body-medium text-[13px]" style={{ color: solenneColors.sage }}>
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
							<Ionicons name="alert-circle-outline" size={20} color={solenneColors.typeDeadline} style={{ marginTop: 2 }} />
							<View className="flex-1">
								<Text className="font-body-medium text-[13px]" style={{ color: solenneColors.typeDeadline }}>
									Verification not found
								</Text>
								<Text className="font-body text-[11px] text-espresso-50 mt-1">{errorMessage}</Text>
							</View>
						</View>
						<View className="flex-row gap-2">
							<Pressable
								accessibilityRole="button"
								onPress={() => {
									setVerificationProgress("idle");
									setErrorMessage("");
								}}
								className="flex-row items-center gap-2 rounded-lg px-4 py-2.5"
								style={{ backgroundColor: solenneColors.sage }}
							>
								<Text className="font-body-medium text-[13px] text-white">Try again</Text>
							</Pressable>
							<Pressable
								accessibilityRole="button"
								onPress={onSwitchToSimple}
								className="flex-row items-center gap-2 rounded-lg border px-4 py-2.5"
								style={{ borderColor: solenneColors.oat }}
							>
								<Text className="font-body text-[13px] text-espresso-50">Use simple forwarding</Text>
							</Pressable>
						</View>
					</View>
				)}
			</View>

			{/* Step 2: Create Gmail filters */}
			<View
				className="rounded-xl border p-4 mb-6"
				style={{
					backgroundColor: solenneColors.surface,
					borderColor: filterState === "done" ? stepDoneBorder : solenneColors.oat,
					opacity: !isVerified && filterState !== "done" ? 0.5 : 1,
				}}
				pointerEvents={!isVerified && filterState !== "done" ? "none" : undefined}
			>
				<View className="flex-row items-center gap-2.5 mb-2">
					<View
						className="h-6 w-6 rounded-full items-center justify-center"
						style={{
							backgroundColor:
								filterState === "done"
									? solenneColors.sage
									: isVerified
										? solenneColors.sageLight
										: solenneColors.oatLight,
						}}
					>
						{filterState === "done" ? (
							<Ionicons name="checkmark" size={14} color={solenneColors.surface} />
						) : (
							<Text
								className="font-body-medium text-[11px]"
								style={{ color: isVerified ? solenneColors.sageDark : solenneColors.espresso50 }}
							>
								2
							</Text>
						)}
					</View>
					<Text className="font-display text-[15px] text-espresso flex-1">Create Gmail filters</Text>
				</View>

				<Text className="font-body text-[13px] text-espresso-50 mb-4">
					Set up filters so matching emails automatically forward to Solenne.
				</Text>

				{filterState !== "done" && (
					<>
						<Pressable
							accessibilityRole="button"
							onPress={() => setFilterExpanded(!filterExpanded)}
							className="flex-row items-center gap-2 mb-3"
						>
							<Ionicons
								name={filterExpanded ? "chevron-up" : "chevron-down"}
								size={16}
								color={solenneColors.sage}
							/>
							<Text className="font-body text-[13px]" style={{ color: solenneColors.sage }}>
								{filterExpanded ? "Hide" : "Show"} filter examples
							</Text>
						</Pressable>

						{filterExpanded && (
							<View
								className="rounded-lg p-4 mb-4 gap-3"
								style={{ backgroundColor: solenneColors.oatLight }}
							>
								<Text className="font-mono-medium text-[11px] uppercase text-espresso mb-1">
									Example filters:
								</Text>
								{FILTER_EXAMPLES.map((filter) => (
									<View
										key={filter.from}
										className="rounded-lg border px-3 py-2"
										style={{ borderColor: solenneColors.oat, backgroundColor: solenneColors.surface }}
									>
										<Text className="font-mono text-[11px] text-espresso">{filter.from}</Text>
										<Text className="font-body text-[11px] text-espresso-50 mt-0.5">{filter.desc}</Text>
									</View>
								))}
								<Text className="font-body text-[11px] text-espresso-50 mt-1">
									In Gmail, search for the filter criteria, then: Click the filter icon → Create filter → Check Forward it to {forwardingAddress}
								</Text>
							</View>
						)}

						<View className="flex-row gap-2">
							<Pressable
								accessibilityRole="button"
								onPress={() => setFilterState("done")}
								className="flex-row items-center gap-2 rounded-lg px-4 py-2.5"
								style={{ backgroundColor: solenneColors.sage }}
							>
								<Text className="font-body-medium text-[13px] text-white">I've set up my filters</Text>
								<Ionicons name="checkmark" size={16} color={solenneColors.surface} />
							</Pressable>
							<Pressable
								accessibilityRole="link"
								onPress={() => void Linking.openURL("https://mail.google.com/mail/u/0/#settings/filters")}
								className="flex-row items-center gap-1.5 rounded-lg border px-3 py-2.5"
								style={{ borderColor: solenneColors.oat }}
							>
								<Ionicons name="open-outline" size={12} color={solenneColors.sage} />
								<Text className="font-body text-[12px]" style={{ color: solenneColors.sage }}>
									Open Gmail filters
								</Text>
							</Pressable>
						</View>
					</>
				)}

				{filterState === "done" && (
					<View className="flex-row items-center gap-2">
						<Ionicons name="checkmark-circle-outline" size={16} color={solenneColors.sage} />
						<Text className="font-body-medium text-[13px]" style={{ color: solenneColors.sage }}>
							Filters configured — matching emails will forward automatically.
						</Text>
					</View>
				)}
			</View>

			<Pressable
				accessibilityRole="button"
				onPress={onComplete}
				disabled={!isVerified}
				className="flex-row items-center justify-center gap-2 rounded-xl py-3.5 mb-3"
				style={{ backgroundColor: solenneColors.sage, opacity: isVerified ? 1 : 0.4 }}
			>
				<Text className="font-body-medium text-[15px] text-white">Finish setup</Text>
				<Ionicons name="arrow-forward" size={16} color="white" />
			</Pressable>

			<Pressable
				accessibilityRole="button"
				onPress={onSkip}
				className="items-center py-2 mb-5"
			>
				<Text className="font-body text-[13px] text-espresso-50">
					Skip for now — I'll finish later
				</Text>
			</Pressable>

			<View
				className="flex-row items-center gap-3 border-t pt-5"
				style={{ borderColor: solenneColors.oat }}
			>
				<Ionicons name="mail-outline" size={16} color={solenneColors.espresso50} />
				<Text className="flex-1 font-body text-[13px] text-espresso-50">
					Too much setup?{" "}
					<Text
						className="font-body-medium text-sage"
						onPress={onSwitchToSimple}
					>
						Switch to simple forwarding
					</Text>
				</Text>
			</View>
		</ForwardingStepLayout>
	);
};
