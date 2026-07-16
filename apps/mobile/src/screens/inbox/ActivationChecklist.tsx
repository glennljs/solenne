import { Feather } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { registerPushNotifications } from "@/notifications/registerPushNotifications";
import { CopyTextButton } from "@/screens/CopyTextButton";

import type { NotificationsChecklistStep } from "./inboxUtils";

export type ChecklistStepKey =
	| "first_email"
	| "first_approval"
	| "notifications"
	| "invite";

type ChecklistStep = {
	key: ChecklistStepKey;
	label: string;
	hint: string;
	done: boolean;
};

type ActivationChecklistProps = {
	forwardingAddress?: string;
	hasReceivedEmail: boolean;
	hasApprovedItem: boolean;
	hasHouseholdPartner: boolean;
	/**
	 * When provided, renders the "Turn on notifications" step. Omitted for
	 * users outside the contextual re-ask audience (see
	 * getNotificationsChecklistStep), whose checklist keeps three steps.
	 */
	notificationsStep?: NotificationsChecklistStep;
	/**
	 * When provided, renders the dismiss control and persists the dismissal.
	 * Omitted when the checklist is shown from a place it can always be
	 * revisited (e.g. Settings), where dismissing makes no sense.
	 */
	onDismiss?: () => void;
};

export const ActivationChecklist = ({
	forwardingAddress,
	hasReceivedEmail,
	hasApprovedItem,
	hasHouseholdPartner,
	notificationsStep,
	onDismiss,
}: ActivationChecklistProps) => {
	const router = useRouter();
	const dismiss = useMutation(api.users.dismissActivationChecklist);
	const registerPushDevice = useMutation(api.notifications.registerPushDevice);
	const updatePrefs = useMutation(api.notifications.updateCurrentPreferences);
	const markPushPrompted = useMutation(
		api.notifications.markPushPermissionPrompted,
	);
	const [isEnablingNotifications, setIsEnablingNotifications] = useState(false);

	const steps = useMemo<ChecklistStep[]>(
		() => [
			{
				key: "first_email",
				label: "Forward your first email",
				hint: "Try a permission slip or fee notice.",
				done: hasReceivedEmail,
			},
			{
				key: "first_approval",
				label: "Approve your first item",
				hint: "Solenne suggests; you decide.",
				done: hasApprovedItem,
			},
			...(notificationsStep
				? [
						{
							key: "notifications" as const,
							label: "Turn on notifications",
							hint: "Get a ping when Solenne finds something new.",
							done: notificationsStep.done,
						},
					]
				: []),
			{
				key: "invite",
				label: "Invite your partner",
				hint: "Split the load — same inbox, both phones.",
				done: hasHouseholdPartner,
			},
		],
		[hasApprovedItem, hasHouseholdPartner, hasReceivedEmail, notificationsStep],
	);

	// Mirrors the onboarding NotificationsPrompt enable flow: whatever the OS
	// prompt outcome, markPushPermissionPrompted latches the step done so the
	// user is never trapped on a step they can only finish in iOS Settings.
	const handleEnableNotifications = async () => {
		if (isEnablingNotifications) return;
		setIsEnablingNotifications(true);
		try {
			const result = await registerPushNotifications(registerPushDevice);
			await markPushPrompted({});
			if (result.status === "registered") {
				await updatePrefs({ pushEnabled: true });
			}
			trackEvent("notifications_onboarding_enabled", { source: "checklist" });
		} catch (error) {
			await markPushPrompted({}).catch(() => {});
			console.warn("Push notification checklist step failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setIsEnablingNotifications(false);
		}
	};

	const completedCount = steps.filter((step) => step.done).length;
	const total = steps.length;
	const seenCompletionsRef = useRef<Set<ChecklistStepKey>>(
		new Set(steps.filter((step) => step.done).map((step) => step.key)),
	);

	useEffect(() => {
		for (const step of steps) {
			if (step.done && !seenCompletionsRef.current.has(step.key)) {
				seenCompletionsRef.current.add(step.key);
				trackEvent("activation_checklist_step_completed", { step: step.key });
			}
		}
	}, [steps]);

	const handleDismiss = () => {
		if (!onDismiss) return;
		void dismiss({});
		trackEvent("activation_checklist_dismissed", { completedCount });
		onDismiss();
	};

	return (
		<View
			className="gap-3 rounded-xl border px-4 py-4"
			style={{
				backgroundColor: solenneColors.surface,
				borderColor: mixColor(solenneColors.sage, 0.22),
			}}
		>
			<View className="flex-row items-start justify-between gap-3">
				<View className="flex-1 gap-[2px]">
					<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
						Get started · {completedCount} of {total}
					</Text>
					<Text className="text-espresso font-body-bold text-[15px] leading-[20px]">
						Set up Solenne
					</Text>
				</View>
				{onDismiss ? (
					<Pressable
						accessibilityLabel="Dismiss checklist"
						accessibilityRole="button"
						hitSlop={8}
						onPress={handleDismiss}
						className="items-center rounded-full h-7 justify-center w-7"
					>
						<Feather name="x" size={15} color={solenneColors.espresso50} />
					</Pressable>
				) : null}
			</View>

			<View
				className="rounded-full overflow-hidden h-[4px]"
				style={{ backgroundColor: mixColor(solenneColors.sage, 0.14) }}
			>
				<View
					className="h-[4px]"
					style={{
						backgroundColor: solenneColors.sage,
						width: `${(completedCount / total) * 100}%`,
					}}
				/>
			</View>

			<View className="gap-2 pt-1">
				{steps.map((step) => (
					<ChecklistRow
						key={step.key}
						step={step}
						forwardingAddress={forwardingAddress}
						onInvitePress={() => router.push("/settings/household")}
						onNotificationsPress={() => {
							void handleEnableNotifications();
						}}
						isEnablingNotifications={isEnablingNotifications}
					/>
				))}
			</View>
		</View>
	);
};

type ChecklistRowProps = {
	step: ChecklistStep;
	forwardingAddress?: string;
	onInvitePress: () => void;
	onNotificationsPress: () => void;
	isEnablingNotifications: boolean;
};

const ChecklistRow = ({
	step,
	forwardingAddress,
	onInvitePress,
	onNotificationsPress,
	isEnablingNotifications,
}: ChecklistRowProps) => {
	const labelColor = step.done
		? solenneColors.espresso50
		: solenneColors.espresso;
	const labelStyle = step.done
		? { textDecorationLine: "line-through" as const }
		: undefined;

	const renderAction = () => {
		if (step.done) return null;
		if (step.key === "first_email" && forwardingAddress) {
			return (
				<CopyTextButton
					accessibilityLabel={`Copy forwarding address ${forwardingAddress}`}
					label="Copy address"
					text={forwardingAddress}
					onCopied={() => {
						trackEvent("forwarding_address_copied", {
							kind: "address",
							source: "inbox",
						});
					}}
				/>
			);
		}
		if (step.key === "notifications") {
			return (
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Turn on notifications"
					disabled={isEnablingNotifications}
					onPress={onNotificationsPress}
					className="items-center rounded-full flex-row gap-[6px] px-3 py-[6px]"
					style={{ backgroundColor: mixColor(solenneColors.sage, 0.12) }}
				>
					{isEnablingNotifications ? (
						<ActivityIndicator size={13} color={solenneColors.sageDark} />
					) : (
						<Feather name="bell" size={13} color={solenneColors.sageDark} />
					)}
					<Text className="text-sage-dark font-body-medium text-[12px] leading-[16px]">
						Turn on
					</Text>
				</Pressable>
			);
		}
		if (step.key === "invite") {
			return (
				<Pressable
					accessibilityRole="button"
					onPress={onInvitePress}
					className="items-center rounded-full flex-row gap-[6px] px-3 py-[6px]"
					style={{ backgroundColor: mixColor(solenneColors.sage, 0.12) }}
				>
					<Feather name="user-plus" size={13} color={solenneColors.sageDark} />
					<Text className="text-sage-dark font-body-medium text-[12px] leading-[16px]">
						Invite
					</Text>
				</Pressable>
			);
		}
		return null;
	};

	return (
		<View className="flex-row items-start gap-3">
			<View
				className="items-center justify-center rounded-full mt-[2px]"
				style={{
					backgroundColor: step.done ? solenneColors.sage : "transparent",
					borderColor: step.done
						? solenneColors.sage
						: mixColor(solenneColors.espresso, 0.22),
					borderWidth: step.done ? 0 : 1.5,
					height: 18,
					width: 18,
				}}
			>
				{step.done ? (
					<Feather name="check" size={11} color={solenneColors.surface} />
				) : null}
			</View>
			<View className="flex-1 gap-[1px]">
				<Text
					className="font-body-medium text-[14px] leading-[19px]"
					style={[{ color: labelColor }, labelStyle]}
				>
					{step.label}
				</Text>
				{!step.done ? (
					<Text className="text-espresso-50 font-body text-[12px] leading-[17px]">
						{step.hint}
					</Text>
				) : null}
			</View>
			{renderAction()}
		</View>
	);
};
