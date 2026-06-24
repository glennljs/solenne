import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { useAction, useMutation, useQuery } from "convex/react";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { Button, StatusPill } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import {
	annualSavingsPercent,
	type BillingPeriod,
	formatPeriodLabel,
	getPlanLimits,
	HOUSEHOLD_PLAN_CAPS,
	MONTHLY_PRICE_FALLBACK,
	PARTNER_INVITE_FEATURE,
	PLAN_INCLUDED_FEATURES,
	TRIAL_LENGTH_DAYS,
	trialDaysLeft,
} from "@/lib/billingPlan";
import {
	ensureRevenueCatConfigured,
	getOfferingPackages,
	getPackage,
	getRevenueCatErrorMessage,
	getRevenueCatIosKey,
	isUserCancelledError,
	logInRevenueCat,
	type NativePackageInfo,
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

const DEFAULT_OFFERING_ID = "default";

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
	return "Household";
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
	const [selectedPeriod, setSelectedPeriod] =
		useState<BillingPeriod>("monthly");
	const [offeringPackages, setOfferingPackages] = useState<{
		monthly: NativePackageInfo | null;
		annual: NativePackageInfo | null;
	} | null>(null);
	const iosKey = getRevenueCatIosKey();
	const purchasesAvailable = Platform.OS === "ios" && Boolean(iosKey);

	useEffect(() => {
		trackEvent("settings_viewed", { tab: "billing" });
	}, []);

	// Read live offering prices so the hero, plan picker and "next payment" line
	// show real amounts. Configuration is idempotent and offerings are not
	// user-specific, so no login is required.
	useEffect(() => {
		if (!purchasesAvailable || !iosKey) return;
		let cancelled = false;
		void (async () => {
			try {
				ensureRevenueCatConfigured(iosKey);
				const packages = await getOfferingPackages(DEFAULT_OFFERING_ID);
				if (!cancelled) setOfferingPackages(packages);
			} catch {
				// Keep the fallback price if offerings fail to load.
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [purchasesAvailable, iosKey]);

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
		access.status === "none"
			? `Start ${TRIAL_LENGTH_DAYS}-day free trial`
			: "Resubscribe";
	const canRestore = isOwner && purchasesAvailable && access.plan !== "comp";
	const canManage = isOwner && Boolean(access.managementUrl);

	const monthlyInfo = offeringPackages?.monthly ?? null;
	const annualInfo = offeringPackages?.annual ?? null;
	const monthlyPrice = monthlyInfo?.priceString ?? MONTHLY_PRICE_FALLBACK;
	const annualPrice = annualInfo?.priceString;
	const savingsPct =
		monthlyInfo && annualInfo
			? annualSavingsPercent(monthlyInfo.price, annualInfo.price)
			: undefined;
	const priceForPeriod = (
		period: BillingPeriod,
	): { amount: string | undefined; unit: string } =>
		period === "annual"
			? { amount: annualPrice, unit: "year" }
			: { amount: monthlyPrice, unit: "month" };

	const isEntitled =
		access.entitlementActive &&
		(access.status === "trialing" ||
			access.status === "active" ||
			access.status === "in_grace");
	const activePeriod: BillingPeriod = access.billingPeriod ?? "monthly";
	const heroPeriod = isEntitled ? activePeriod : selectedPeriod;
	const heroPrice = priceForPeriod(heroPeriod);
	const renewalPrice = priceForPeriod(activePeriod).amount ?? monthlyPrice;
	const trialEnds = formatDate(access.trialEndsAt);
	const renewalDate = formatDate(access.currentPeriodEnd);
	const daysLeft = trialDaysLeft(access.trialEndsAt);
	// Still entitled but set not to renew (canceled trial or paid plan): surface
	// "Canceling" on the pill instead of the plain status.
	const isCanceling =
		access.willRenew === false &&
		(access.status === "trialing" || access.status === "active");
	const pillTone = isCanceling ? "warning" : statusTone(access.status);
	const pillLabel = isCanceling ? "Canceling" : statusLabels[access.status];

	const planCaps =
		isEntitled || access.plan === "comp" ? access.caps : HOUSEHOLD_PLAN_CAPS;
	const planLimits = getPlanLimits(planCaps);
	const featuresFooter = [
		...PLAN_INCLUDED_FEATURES,
		...(access.partnerInvite ? [PARTNER_INVITE_FEATURE] : []),
	].join(" · ");

	const getStatusLine = (): string => {
		if (access.plan === "comp") {
			return "This household has full access through a complimentary grant.";
		}
		if (access.status === "trialing") {
			if (access.willRenew === false) {
				return trialEnds
					? `Your trial stays active until ${trialEnds}, then it won't convert to a paid plan.`
					: "Your trial won't convert to a paid plan.";
			}
			const tail = `Then ${renewalPrice}/${priceForPeriod(activePeriod).unit} unless you cancel.`;
			if (daysLeft !== undefined && trialEnds) {
				return `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left · free until ${trialEnds}. ${tail}`;
			}
			return `Your ${TRIAL_LENGTH_DAYS}-day free trial is active. ${tail}`;
		}
		if (access.status === "active") {
			if (access.willRenew === false) {
				return renewalDate
					? `Your plan ends ${renewalDate} and will not renew.`
					: "Your plan is set to cancel at the end of the period.";
			}
			return renewalDate
				? `Next payment · ${renewalPrice} on ${renewalDate}.`
				: "Your subscription is active.";
		}
		if (access.status === "in_grace") {
			return "Payment issue — update billing to restore email processing and AI. Existing reminders keep working.";
		}
		if (access.status === "canceled") {
			return renewalDate
				? `Access continues until ${renewalDate}.`
				: "Your subscription is canceled.";
		}
		if (access.status === "expired") {
			return "Restore billing to reactivate forwarding and processing.";
		}
		return `Start your ${TRIAL_LENGTH_DAYS}-day free trial — then ${monthlyPrice}/month. Cancel anytime.`;
	};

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
			const rcPackage = await getPackage(prepared.offeringId, selectedPeriod);
			trackEvent("billing_checkout_opened", {
				surface: "ios",
				source: "settings",
				plan: access.plan,
				status: access.status,
				period: selectedPeriod,
			});
			await purchaseTrialPackage(rcPackage);
			const syncedAccess = await runSync();
			trackEvent("billing_checkout_completed", {
				surface: "ios",
				source: "settings",
				period: selectedPeriod,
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
					<StatusPill tone={pillTone}>{pillLabel}</StatusPill>
				</View>

				<View className="gap-1">
					<View className="flex-row items-baseline gap-1">
						<Text className="text-espresso font-display text-[28px] leading-[32px]">
							{access.plan === "comp" ? "Complimentary" : heroPrice.amount}
						</Text>
						{access.plan !== "comp" && heroPrice.amount ? (
							<Text className="text-espresso-50 font-body text-[14px]">
								/ {heroPrice.unit}
							</Text>
						) : null}
					</View>
					{isEntitled && access.billingPeriod ? (
						<Text className="text-espresso-50 font-body-medium text-[12px]">
							{formatPeriodLabel(access.billingPeriod)}
						</Text>
					) : null}
					<Text className="text-espresso-50 font-body text-[13px] leading-[19px]">
						{getStatusLine()}
					</Text>
				</View>

				{canStartCheckout && purchasesAvailable ? (
					<View className="gap-2">
						<View className="border-oat bg-oat-light flex-row self-start rounded-full border p-[2px]">
							{(["monthly", "annual"] as const).map((period) => {
								const selected = selectedPeriod === period;
								return (
									<Pressable
										key={period}
										onPress={() => setSelectedPeriod(period)}
										className={`flex-row items-center gap-1.5 rounded-full px-3 py-1.5 ${
											selected ? "bg-surface" : ""
										}`}
									>
										<Text
											className={`font-body-medium text-[13px] ${
												selected ? "text-espresso" : "text-espresso-50"
											}`}
										>
											{period === "monthly" ? "Monthly" : "Annual"}
										</Text>
										{period === "annual" && savingsPct ? (
											<View className="bg-sage-light rounded-full px-1.5 py-[1px]">
												<Text className="text-sage-dark font-body-medium text-[10px]">
													Save {savingsPct}%
												</Text>
											</View>
										) : null}
									</Pressable>
								);
							})}
						</View>
						<Text className="text-espresso-50 font-body text-[12px]">
							{priceForPeriod(selectedPeriod).amount ?? monthlyPrice} /{" "}
							{priceForPeriod(selectedPeriod).unit} · {TRIAL_LENGTH_DAYS}-day
							free trial, cancel anytime
						</Text>
					</View>
				) : null}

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

			<SettingsGroup title="What's included" footer={featuresFooter}>
				{planLimits.map((limit) => (
					<SettingsRow
						key={limit.label}
						label={limit.label}
						value={limit.value}
					/>
				))}
			</SettingsGroup>

			<SettingsGroup
				title="Access"
				footer="Questions about payment, access, or a comped household? Email support@solenne.life."
			>
				{access.billingPeriod ? (
					<SettingsRow
						label="Billing cycle"
						description="The interval your subscription renews on."
						value={access.billingPeriod === "annual" ? "Annual" : "Monthly"}
					/>
				) : null}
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
