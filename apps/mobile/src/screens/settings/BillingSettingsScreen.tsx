import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { REVENUECAT_DEFAULT_OFFERING_ID } from "@solenne/constants";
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
	SUPPORT_EMAIL,
	TRIAL_LENGTH_DAYS,
	trialDaysLeft,
} from "@/lib/billingPlan";
import { marketingPricingNoteUrl } from "@/lib/marketingUrl";
import {
	ensureRevenueCatConfigured,
	getOfferingPackages,
	getPackage,
	getRevenueCatErrorMessage,
	getRevenueCatIosKey,
	isRestoreLinkedElsewhereError,
	isUserCancelledError,
	logInRevenueCat,
	type NativePackageInfo,
	presentCustomerCenter,
	purchaseTrialPackage,
	RESTORE_LINKED_ELSEWHERE_MESSAGE,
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
	return "Household";
};

const getForwardingDescription = (forwardingActive: boolean): string => {
	if (forwardingActive) return "Your forwarding address is active.";
	return "Forwarding address is being prepared for this household.";
};

type PendingAction = "checkout" | "restore" | null;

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
				const packages = await getOfferingPackages(
					REVENUECAT_DEFAULT_OFFERING_ID,
				);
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
	const isWebManaged = access.managedVia === "web";
	// Web subscribers manage billing at solenne.life — don't surface a native
	// Customer Center (it's App Store-only) or a tappable Stripe portal link
	// (Apple compliance risk). Show informational text instead.
	const canManage = isOwner && !isWebManaged && Boolean(access.managementUrl);
	const canShowWebManagedInfo = isOwner && isWebManaged;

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
		// Non-owner members can't manage billing, so the status line is framed
		// around the household rather than the personal "your subscription / next
		// payment" wording the owner sees.
		if (!isOwner) {
			if (access.plan === "comp") {
				return "This household has full access through a complimentary grant.";
			}
			if (isEntitled) {
				if (access.status === "in_grace") {
					return "Payment issue — a household owner needs to update billing. Existing reminders keep working.";
				}
				return "Household plan active — this household has full access.";
			}
			if (access.status === "canceled") {
				return renewalDate
					? `Household access continues until ${renewalDate}.`
					: "This household's plan has been canceled.";
			}
			return "This household doesn't have an active plan. A household owner can start one.";
		}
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
		const selected = priceForPeriod(selectedPeriod);
		const selectedAmount = selected.amount ?? monthlyPrice;
		return `Start your ${TRIAL_LENGTH_DAYS}-day free trial — then ${selectedAmount}/${selected.unit}. Cancel anytime.`;
	};

	const syncAccessSilently = async () =>
		await syncBillingState({ householdId });

	const runRestoreSync = async () => {
		return await syncRestoredBillingState({ householdId });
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
			const syncedAccess = await syncAccessSilently();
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
				outcome: restoredAccess.entitlementActive ? "restored" : "none_found",
			});
			setMessage(
				restoredAccess.entitlementActive
					? "Purchases restored."
					: "No active Solenne purchases were found for this App Store account.",
			);
		} catch (error) {
			const linkedElsewhere = isRestoreLinkedElsewhereError(error);
			const errorMessage = linkedElsewhere
				? RESTORE_LINKED_ELSEWHERE_MESSAGE
				: getRevenueCatErrorMessage(error);
			trackEvent("billing_restore_failed", {
				surface: "ios",
				source: "settings",
				error: errorMessage,
				outcome: linkedElsewhere ? "linked_elsewhere" : "failed",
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
			if (purchasesAvailable && iosKey) {
				// Native in-app Customer Center (status, cancel, plan changes).
				ensureRevenueCatConfigured(iosKey);
				await presentCustomerCenter();
			} else {
				await WebBrowser.openBrowserAsync(access.managementUrl);
			}
		} catch {
			// Customer Center unavailable/failed — fall back to the hosted page.
			try {
				await WebBrowser.openBrowserAsync(access.managementUrl);
			} catch {
				// Browser also failed; the sync below keeps state fresh.
			}
		}
		await syncAccessSilently().catch(() => {});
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

				{canShowWebManagedInfo ? (
					<View className="rounded-lg bg-oat-light px-3 py-2">
						<Text className="text-espresso-50 font-body text-[12px] leading-[17px]">
							Your subscription is managed on the web. Visit
							solenne.life/settings to update your plan or billing details.
						</Text>
					</View>
				) : null}

				{canRestore ? (
					<Button
						variant="outline"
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
							Billing is managed by a household owner.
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
				footer={`Questions about payment, access, or a comped household? Email ${SUPPORT_EMAIL}.`}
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
					description={getForwardingDescription(forwardingActive)}
					value={forwardingActive ? "Active" : "Ready"}
					rightSlot={
						!forwardingActive ? (
							<Feather
								name="check-circle"
								size={16}
								color={solenneColors.sageDark}
							/>
						) : null
					}
				/>
				<SettingsRow
					label="About our pricing"
					description="Why Solenne is $9.99/month, in plain terms."
					onPress={() => {
						trackEvent("billing_pricing_note_clicked", {
							surface: "ios",
							source: "settings",
						});
						void WebBrowser.openBrowserAsync(marketingPricingNoteUrl());
					}}
					showChevron
				/>
			</SettingsGroup>
		</SettingsSubScreen>
	);
};
