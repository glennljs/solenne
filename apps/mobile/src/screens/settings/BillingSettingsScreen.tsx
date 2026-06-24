import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { useAction, useMutation, useQuery } from "convex/react";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useMemo, useState } from "react";
import { Platform, Text, View } from "react-native";

import { api } from "@/convex/api";
import { Button, StatusPill } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import {
	ensureRevenueCatConfigured,
	getMonthlyTrialPackage,
	getRevenueCatErrorMessage,
	getRevenueCatIosKey,
	isUserCancelledError,
	logInRevenueCat,
	purchaseTrialPackage,
	restoreRevenueCatPurchases,
} from "@/lib/revenueCatNative";

import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";
import { SettingsSubScreen } from "./SettingsSubScreen";

type BillingStatus =
	| "trialing"
	| "active"
	| "in_grace"
	| "expired"
	| "canceled"
	| "none";

type BillingPlan = "household" | "comp" | "none";

const statusLabels: Record<BillingStatus, string> = {
	trialing: "Trialing",
	active: "Active",
	in_grace: "Read-only grace",
	expired: "Expired",
	canceled: "Canceled",
	none: "No active plan",
};

const statusTone = (
	status: BillingStatus,
): "neutral" | "success" | "warning" | "danger" => {
	if (status === "active" || status === "trialing") return "success";
	if (status === "in_grace") return "warning";
	if (status === "expired") return "danger";
	return "neutral";
};

const formatDate = (timestamp: number | undefined): string | undefined => {
	if (timestamp === undefined) return undefined;
	return new Date(timestamp).toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
};

const getPlanLabel = (plan: BillingPlan): string => {
	if (plan === "household") return "Household";
	if (plan === "comp") return "Comped household";
	return "No active plan";
};

const getStatusDescription = (access: {
	status: BillingStatus;
	plan: BillingPlan;
	trialEndsAt?: number;
	currentPeriodEnd?: number;
}): string => {
	const trialEnds = formatDate(access.trialEndsAt);
	const currentPeriodEnd = formatDate(access.currentPeriodEnd);

	if (access.plan === "comp") {
		return "This household has full access through a manual grant.";
	}
	if (access.status === "trialing") {
		return trialEnds
			? `Your 14-day trial ends ${trialEnds}.`
			: "Your 14-day trial is active.";
	}
	if (access.status === "active") {
		return currentPeriodEnd
			? `Renews ${currentPeriodEnd}.`
			: "Your subscription is active.";
	}
	if (access.status === "in_grace") {
		return "Existing reminders continue, but new email processing and AI work are paused until billing recovers.";
	}
	if (access.status === "canceled") {
		return currentPeriodEnd
			? `Access continues until ${currentPeriodEnd}.`
			: "Your subscription is canceled.";
	}
	if (access.status === "expired") {
		return "Restore billing to reactivate forwarding and processing.";
	}
	return "Start a 14-day free trial to activate forwarding, email processing, and AI assistance.";
};

const getForwardingDescription = (
	forwardingActive: boolean,
	forwardingLocked: boolean,
): string => {
	if (forwardingActive) return "Your forwarding address is active.";
	if (forwardingLocked) {
		return "Forwarding is locked until this household has trial, paid, or comp access.";
	}
	return "Forwarding can be activated for this household.";
};

type PendingAction = "checkout" | "sync" | "restore" | null;

export const BillingSettingsScreen = () => {
	const household = useQuery(api.households.getCurrentHousehold);
	const currentUser = useQuery(api.users.getCurrentUser);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const access = useQuery(
		api.billing.getAccess,
		household ? { householdId: household._id } : "skip",
	);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
	const preparePurchase = useMutation(api.billing.preparePurchase);
	const syncBillingState = useAction(api.billing.syncCurrentUserBillingState);
	const syncRestoredBillingState = useAction(
		api.billing.syncCurrentUserRestoredBillingState,
	);

	const [pendingAction, setPendingAction] = useState<PendingAction>(null);
	const [message, setMessage] = useState<string | null>(null);
	const iosKey = getRevenueCatIosKey();
	const purchasesAvailable = Platform.OS === "ios" && Boolean(iosKey);

	useEffect(() => {
		trackEvent("settings_viewed", { tab: "billing" });
	}, []);

	const currentMembership = useMemo(
		() =>
			currentUser && members
				? members.find(
						(membership) => membership.member.userId === currentUser._id,
					)
				: undefined,
		[currentUser, members],
	);
	const isOwner = currentMembership?.member.role === "owner";

	if (household === undefined || currentUser === undefined) return null;
	if (household === null || currentUser === null) {
		return (
			<SettingsSubScreen>
				<View className="bg-surface border-oat border rounded-xl p-4">
					<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
						Create or join a household before managing billing.
					</Text>
				</View>
			</SettingsSubScreen>
		);
	}
	if (!members || !access || forwardingInbox === undefined) return null;

	const householdId: Id<"households"> = household._id;
	const forwardingActive =
		forwardingInbox?.status === "active" &&
		Boolean(forwardingInbox?.forwardingAddress);
	const forwardingLocked = access.enforced && !access.canActivateForwarding;
	// A lapsed owner (expired/canceled) can re-subscribe through the same purchase
	// flow; the App Store decides intro eligibility and `preparePurchase` no longer
	// blocks a same-household repurchase.
	const canStartCheckout =
		isOwner &&
		access.plan !== "comp" &&
		!access.entitlementActive &&
		(access.status === "none" ||
			access.status === "expired" ||
			access.status === "canceled");
	const checkoutLabel =
		access.status === "none" ? "Start 14-day free trial" : "Resubscribe";
	const canRestore = isOwner && purchasesAvailable && access.plan !== "comp";
	const canManage = isOwner && Boolean(access.managementUrl);
	const trialEnds = formatDate(access.trialEndsAt);
	const renewalDate = formatDate(access.currentPeriodEnd);

	const runSync = async () => await syncBillingState({ householdId });

	const runRestoreSync = async () => {
		return await syncRestoredBillingState({ householdId });
	};

	const handleSync = async () => {
		if (pendingAction) return;
		setPendingAction("sync");
		setMessage(null);
		try {
			await runSync();
			setMessage("Billing status refreshed.");
		} catch (error) {
			setMessage(getRevenueCatErrorMessage(error));
		} finally {
			setPendingAction(null);
		}
	};

	const handleStartCheckout = async () => {
		if (pendingAction || !purchasesAvailable || !iosKey) return;
		setPendingAction("checkout");
		setMessage(null);
		try {
			const prepared = await preparePurchase({ householdId });
			ensureRevenueCatConfigured(iosKey);
			await logInRevenueCat(prepared.appUserId);
			const monthlyPackage = await getMonthlyTrialPackage(prepared.offeringId);
			trackEvent("billing_checkout_opened", {
				surface: "ios",
				source: "settings",
				plan: access.plan,
				status: access.status,
			});
			await purchaseTrialPackage(monthlyPackage);
			const syncedAccess = await runSync();
			trackEvent("billing_checkout_completed", {
				surface: "ios",
				source: "settings",
				resultingStatus: syncedAccess.status,
			});
			setMessage(
				syncedAccess.status === "trialing"
					? "Your trial is active."
					: "Your subscription is active.",
			);
		} catch (error) {
			if (isUserCancelledError(error)) {
				trackEvent("billing_checkout_canceled", {
					surface: "ios",
					source: "settings",
				});
			} else {
				const errorMessage = getRevenueCatErrorMessage(error);
				trackEvent("billing_checkout_failed", {
					surface: "ios",
					source: "settings",
					error: errorMessage,
				});
				setMessage(errorMessage);
			}
		} finally {
			setPendingAction(null);
		}
	};

	const handleRestore = async () => {
		if (pendingAction || !purchasesAvailable || !iosKey) return;
		setPendingAction("restore");
		setMessage(null);
		try {
			trackEvent("billing_restore_started", {
				surface: "ios",
				source: "settings",
			});
			ensureRevenueCatConfigured(iosKey);
			if (currentUser._id) await logInRevenueCat(currentUser._id);
			await restoreRevenueCatPurchases();
			const restoredAccess = await runRestoreSync();
			trackEvent("billing_restore_completed", {
				surface: "ios",
				source: "settings",
				entitlementActive: restoredAccess.entitlementActive,
			});
			setMessage(
				restoredAccess.entitlementActive
					? "Purchases restored."
					: "No active Solenne purchases were found for this App Store account.",
			);
		} catch (error) {
			const errorMessage = getRevenueCatErrorMessage(error);
			trackEvent("billing_restore_failed", {
				surface: "ios",
				source: "settings",
				error: errorMessage,
			});
			setMessage(errorMessage);
		} finally {
			setPendingAction(null);
		}
	};

	const handleManage = async () => {
		if (!access.managementUrl || pendingAction) return;
		trackEvent("billing_manage_opened", {
			surface: "ios",
			source: "settings",
		});
		try {
			await WebBrowser.openBrowserAsync(access.managementUrl);
		} catch {
			// Browser failed to open — fall through to a sync so state stays fresh.
		}
		await handleSync();
	};

	return (
		<SettingsSubScreen>
			<View className="bg-surface border-oat border rounded-xl gap-4 p-5">
				<View className="flex-row items-center justify-between">
					<Text className="text-espresso font-body-bold text-[14px] leading-[20px]">
						{getPlanLabel(access.plan)}
					</Text>
					<StatusPill tone={statusTone(access.status)}>
						{statusLabels[access.status]}
					</StatusPill>
				</View>

				<View className="gap-1">
					<Text className="text-espresso font-display text-[22px] leading-[28px]">
						{statusLabels[access.status]}
					</Text>
					<Text className="text-espresso-50 font-body text-[13px] leading-[19px]">
						{getStatusDescription(access)}
					</Text>
				</View>

				<View className="flex-row gap-3">
					<View className="flex-1 gap-[2px]">
						<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">
							Trial end
						</Text>
						<Text className="text-espresso font-body text-[14px] leading-[20px]">
							{trialEnds ?? "Not active"}
						</Text>
					</View>
					<View className="flex-1 gap-[2px]">
						<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[0.6px] uppercase">
							Renewal
						</Text>
						<Text className="text-espresso font-body text-[14px] leading-[20px]">
							{renewalDate ?? "Not scheduled"}
						</Text>
					</View>
				</View>

				{canStartCheckout && purchasesAvailable ? (
					<Button
						isLoading={pendingAction === "checkout"}
						disabled={pendingAction !== null}
						onPress={() => {
							void handleStartCheckout();
						}}
					>
						{checkoutLabel}
					</Button>
				) : null}

				{canManage ? (
					<Button
						variant="outline"
						disabled={pendingAction !== null}
						onPress={() => {
							void handleManage();
						}}
					>
						Manage subscription
					</Button>
				) : null}

				{canRestore ? (
					<Button
						variant="ghost"
						isLoading={pendingAction === "restore"}
						disabled={pendingAction !== null}
						onPress={() => {
							void handleRestore();
						}}
					>
						Restore purchases
					</Button>
				) : null}

				{canStartCheckout && !purchasesAvailable ? (
					<View className="rounded-lg bg-oat-light px-3 py-2">
						<Text className="text-espresso-50 font-body text-[12px] leading-[17px]">
							Subscriptions aren't available in this build yet. Please check
							back after updating the app.
						</Text>
					</View>
				) : null}

				{!isOwner ? (
					<View className="rounded-lg bg-oat-light px-3 py-2">
						<Text className="text-espresso-50 font-body text-[12px] leading-[17px]">
							Only a household owner can manage billing. You can still see the
							current access state.
						</Text>
					</View>
				) : null}

				{message ? (
					<View className="rounded-lg bg-oat-light px-3 py-2">
						<Text className="text-espresso-50 font-body text-[12px] leading-[17px]">
							{message}
						</Text>
					</View>
				) : null}
			</View>

			<SettingsGroup
				title="Access"
				footer="Questions about payment, access, or a comped household? Email support@solenne.life."
			>
				<SettingsRow
					label="Forwarding access"
					description={getForwardingDescription(
						forwardingActive,
						forwardingLocked,
					)}
					value={
						forwardingActive ? "Active" : forwardingLocked ? "Locked" : "Ready"
					}
					rightSlot={
						!forwardingActive ? (
							<Feather
								name={forwardingLocked ? "lock" : "check-circle"}
								size={16}
								color={
									forwardingLocked
										? solenneColors.espresso50
										: solenneColors.sageDark
								}
							/>
						) : null
					}
				/>
				{isOwner && canSync(access) ? (
					<SettingsRow
						label="Refresh billing status"
						description="Pull the latest subscription state from the App Store."
						showChevron
						disabled={pendingAction !== null}
						onPress={() => {
							void handleSync();
						}}
					/>
				) : null}
			</SettingsGroup>
		</SettingsSubScreen>
	);
};

const canSync = (access: {
	source: "revenuecat" | "manual_comp";
	status: BillingStatus;
}): boolean => access.source === "revenuecat" && access.status !== "none";
