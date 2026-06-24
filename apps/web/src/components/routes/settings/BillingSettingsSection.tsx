import { api } from "@convex/_generated/api";
import { Button } from "@solenne/ui";
import { useAction, useMutation } from "convex/react";
import {
	CheckCircle2,
	CreditCard,
	ExternalLink,
	LifeBuoy,
	Lock,
	RefreshCw,
} from "lucide-react";
import { useMemo, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import {
	ensureRevenueCatPurchases,
	getMonthlyPackage,
	getRevenueCatErrorMessage,
	getRevenueCatWebBillingKey,
	isRevenueCatUserCancelledError,
} from "../../../lib/revenueCatWeb";
import { SettingsList } from "./SettingsList";
import { SettingsRow } from "./SettingsRow";
import { SettingsSection } from "./SettingsSection";
import { settingsSmallButtonClass } from "./settingsStyles";
import { UsageSection } from "./UsageSection";

type BillingStatus =
	| "trialing"
	| "active"
	| "in_grace"
	| "expired"
	| "canceled"
	| "none";

const statusLabels: Record<BillingStatus, string> = {
	trialing: "Trialing",
	active: "Active",
	in_grace: "Read-only grace",
	expired: "Expired",
	canceled: "Canceled",
	none: "No active plan",
};
const CUSTOMER_CENTER_SYNC_FALLBACK_MS = 60_000;

const formatDate = (timestamp: number | undefined): string | undefined => {
	if (timestamp === undefined) return undefined;
	return new Date(timestamp).toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
};

const getPlanLabel = (plan: "household" | "comp" | "none"): string => {
	if (plan === "household") return "Household";
	if (plan === "comp") return "Comped household";
	return "No active plan";
};

const getStatusDescription = (access: {
	status: BillingStatus;
	plan: "household" | "comp" | "none";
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
			: "The subscription is canceled.";
	}
	if (access.status === "expired") {
		return "Restore billing to reactivate forwarding and processing.";
	}
	return "Start a 14-day trial to activate forwarding, email processing, and AI assistance.";
};

const getForwardingDescription = (
	forwardingActive: boolean,
	forwardingLocked: boolean,
): string => {
	if (forwardingActive) return "Forwarding address is active.";
	if (forwardingLocked) {
		return "Forwarding is locked until this household has trial, paid, or comp access.";
	}
	return "Forwarding can be activated for this household.";
};

export const BillingSettingsSection = () => {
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
	const [pendingAction, setPendingAction] = useState<
		"checkout" | "sync" | null
	>(null);
	const [message, setMessage] = useState<string | null>(null);
	const publicKey = getRevenueCatWebBillingKey();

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
	const forwardingActive =
		forwardingInbox?.status === "active" &&
		"forwardingAddress" in forwardingInbox &&
		Boolean(forwardingInbox.forwardingAddress);

	if (household === undefined || currentUser === undefined) return null;
	if (household === null || currentUser === null) {
		return (
			<SettingsSection
				title="Billing"
				description="Create or join a household before managing billing."
			>
				<div className="rounded-xl border border-oat bg-surface p-5 text-sm text-espresso-50">
					No active household.
				</div>
			</SettingsSection>
		);
	}
	if (!members || !access || forwardingInbox === undefined) return null;

	// A lapsed owner (expired/canceled) can re-subscribe through the same checkout;
	// `preparePurchase` no longer blocks a same-household repurchase, and the store
	// decides intro eligibility. Only entitled or comped households hide the CTA.
	const canStartCheckout =
		isOwner &&
		access.plan !== "comp" &&
		!access.entitlementActive &&
		(access.status === "none" ||
			access.status === "expired" ||
			access.status === "canceled");
	const checkoutLabel =
		access.status === "none" ? "Start 14-day trial" : "Resubscribe";
	const canSync =
		isOwner && access.source === "revenuecat" && access.status !== "none";
	const statusDescription = getStatusDescription(access);
	const trialEnds = formatDate(access.trialEndsAt);
	const renewalDate = formatDate(access.currentPeriodEnd);
	const planLabel = getPlanLabel(access.plan);
	const forwardingLocked = access.enforced && !access.canActivateForwarding;
	const forwardingDescription = getForwardingDescription(
		forwardingActive,
		forwardingLocked,
	);
	const annualCopy =
		access.status === "trialing"
			? "Annual switching is hidden during trial. Monthly conversion happens first."
			: "After conversion, Customer Center shows whether switching plans bills today or starts at the next renewal before you confirm.";

	const handleSync = async () => {
		if (pendingAction) return;
		setPendingAction("sync");
		setMessage(null);
		try {
			await syncBillingState({ householdId: household._id });
			setMessage("Billing status refreshed.");
		} catch (error) {
			setMessage(getRevenueCatErrorMessage(error));
		} finally {
			setPendingAction(null);
		}
	};

	const handleStartCheckout = async () => {
		if (pendingAction) return;
		setPendingAction("checkout");
		setMessage(null);
		try {
			const prepared = await preparePurchase({ householdId: household._id });
			const purchases = ensureRevenueCatPurchases({
				apiKey: publicKey ?? "",
				appUserId: prepared.appUserId,
			});
			const monthlyPackage = await getMonthlyPackage(
				purchases,
				prepared.offeringId,
			);
			trackEvent("billing_checkout_opened", {
				surface: "web",
				source: "settings",
				plan: access.plan,
				status: access.status,
			});
			await purchases.purchase({
				rcPackage: monthlyPackage,
				customerEmail: currentUser.email ?? undefined,
				metadata: { householdId: household._id },
			});
			const syncedAccess = await syncBillingState({
				householdId: household._id,
			});
			trackEvent("billing_checkout_completed", {
				surface: "web",
				source: "settings",
				resultingStatus: syncedAccess.status,
			});
			setMessage("Billing status refreshed.");
		} catch (error) {
			if (isRevenueCatUserCancelledError(error)) {
				trackEvent("billing_checkout_canceled", {
					surface: "web",
					source: "settings",
				});
			} else {
				const errorMessage = getRevenueCatErrorMessage(error);
				trackEvent("billing_checkout_failed", {
					surface: "web",
					source: "settings",
					error: errorMessage,
				});
				setMessage(errorMessage);
			}
		} finally {
			setPendingAction(null);
		}
	};

	const handleManage = () => {
		if (!access.managementUrl) return;
		trackEvent("billing_manage_opened", {
			surface: "web",
			source: "settings",
		});

		let synced = false;
		let fallbackTimer: number | undefined;
		const syncOnce = () => {
			if (synced) return;
			synced = true;
			window.removeEventListener("focus", syncOnce);
			if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
			void handleSync();
		};

		window.addEventListener("focus", syncOnce, { once: true });
		fallbackTimer = window.setTimeout(
			syncOnce,
			CUSTOMER_CENTER_SYNC_FALLBACK_MS,
		);
		window.open(access.managementUrl, "_blank", "noopener,noreferrer");
	};

	return (
		<div className="space-y-6">
			<SettingsSection
				title="Billing"
				description="Manage trial, subscription, and access for this household."
				action={
					canSync ? (
						<Button
							onClick={() => void handleSync()}
							size="sm"
							variant="outline"
							className={`${settingsSmallButtonClass} gap-1.5`}
							disabled={pendingAction !== null}
						>
							<RefreshCw className="h-3.5 w-3.5" />
							{pendingAction === "sync" ? "Refreshing..." : "Refresh"}
						</Button>
					) : null
				}
			>
				<div className="space-y-4">
					<div className="rounded-xl border border-oat bg-surface p-5">
						<div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
							<div className="min-w-0 space-y-3">
								<div className="flex flex-wrap items-center gap-2">
									<span className="inline-flex items-center gap-1.5 rounded-full bg-sage-light px-2.5 py-1 text-xs font-medium text-sage-dark">
										<CreditCard className="h-3.5 w-3.5" />
										{planLabel}
									</span>
									<span className="rounded-full bg-oat-light px-2.5 py-1 text-xs font-medium text-espresso-50">
										{statusLabels[access.status]}
									</span>
								</div>
								<div>
									<h3 className="m-0 font-display text-2xl font-medium text-espresso">
										{statusLabels[access.status]}
									</h3>
									<p className="m-0 mt-1 max-w-2xl text-sm leading-relaxed text-espresso-50">
										{statusDescription}
									</p>
								</div>
								<div className="grid gap-3 text-sm sm:grid-cols-2">
									<div>
										<p className="m-0 text-xs font-medium uppercase text-espresso-50">
											Trial end
										</p>
										<p className="m-0 mt-0.5 text-espresso">
											{trialEnds ?? "Not active"}
										</p>
									</div>
									<div>
										<p className="m-0 text-xs font-medium uppercase text-espresso-50">
											Renewal
										</p>
										<p className="m-0 mt-0.5 text-espresso">
											{renewalDate ?? "Not scheduled"}
										</p>
									</div>
								</div>
							</div>

							<div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
								{canStartCheckout ? (
									<Button
										onClick={() => void handleStartCheckout()}
										disabled={pendingAction !== null || !publicKey}
										className="gap-1.5"
										size="sm"
									>
										<CreditCard className="h-4 w-4" />
										{pendingAction === "checkout"
											? "Opening checkout..."
											: checkoutLabel}
									</Button>
								) : null}
								{isOwner && access.managementUrl ? (
									<Button
										onClick={handleManage}
										variant="outline"
										className="gap-1.5"
										size="sm"
									>
										<ExternalLink className="h-4 w-4" />
										Manage subscription
									</Button>
								) : null}
							</div>
						</div>

						{!publicKey && canStartCheckout ? (
							<p className="m-0 mt-4 rounded-lg bg-oat-light px-3 py-2 text-xs text-espresso-50">
								Web checkout is not configured for this build.
							</p>
						) : null}
						{!isOwner ? (
							<p className="m-0 mt-4 rounded-lg bg-oat-light px-3 py-2 text-xs text-espresso-50">
								Only a household owner can manage billing. You can still see the
								current access state.
							</p>
						) : null}
						{message ? (
							<p className="m-0 mt-4 rounded-lg bg-oat-light px-3 py-2 text-xs text-espresso-50">
								{message}
							</p>
						) : null}
					</div>

					<SettingsList>
						<SettingsRow
							title="Forwarding access"
							description={forwardingDescription}
							action={
								forwardingActive ? (
									<span className="inline-flex items-center gap-1.5 text-xs font-medium text-sage-dark">
										<CheckCircle2 className="h-3.5 w-3.5" />
										Active
									</span>
								) : (
									<span
										className={`inline-flex items-center gap-1.5 text-xs font-medium ${
											forwardingLocked ? "text-espresso-50" : "text-sage-dark"
										}`}
									>
										{forwardingLocked ? (
											<Lock className="h-3.5 w-3.5" />
										) : (
											<CheckCircle2 className="h-3.5 w-3.5" />
										)}
										{forwardingLocked ? "Locked" : "Ready"}
									</span>
								)
							}
						/>
						<SettingsRow
							title="Plan changes"
							description={annualCopy}
							action={
								access.status === "trialing" ? (
									<span className="text-xs font-medium text-espresso-50">
										Hidden
									</span>
								) : null
							}
						/>
						<SettingsRow
							title="Support"
							description="Questions about payment, access, or a comped household."
							action={
								<a
									href="mailto:support@solenne.life"
									onClick={() =>
										trackEvent("billing_support_clicked", {
											surface: "web",
											source: "settings",
										})
									}
									className={`su-button ${settingsSmallButtonClass} gap-1.5`}
									data-size="sm"
									data-variant="outline"
								>
									<LifeBuoy className="h-3.5 w-3.5" />
									Email support
								</a>
							}
						/>
					</SettingsList>
				</div>
			</SettingsSection>
			<UsageSection householdId={household._id} />
		</div>
	);
};
