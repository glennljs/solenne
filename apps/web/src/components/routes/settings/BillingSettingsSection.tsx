import { api } from "@convex/_generated/api";
import { REVENUECAT_DEFAULT_OFFERING_ID } from "@solenne/constants";
import { Button, StatusPill } from "@solenne/ui";
import { useAction, useMutation } from "convex/react";
import {
	Check,
	CheckCircle2,
	CreditCard,
	ExternalLink,
	LifeBuoy,
	Receipt,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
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
} from "../../../lib/billingPlan";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import { marketingPricingNoteUrl } from "../../../lib/marketingUrl";
import {
	ensureRevenueCatPurchases,
	getOfferingPackages,
	getPackage,
	getRevenueCatErrorMessage,
	getRevenueCatWebBillingKey,
	isRevenueCatUserCancelledError,
	type RevenueCatPackageInfo,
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

type StatusTone = "neutral" | "success" | "warning" | "danger";

const statusLabels: Record<BillingStatus, string> = {
	trialing: "Trialing",
	active: "Active",
	in_grace: "Read-only grace",
	expired: "Expired",
	canceled: "Canceled",
	none: "No active plan",
};

const statusTone = (status: BillingStatus): StatusTone => {
	if (status === "active" || status === "trialing") return "success";
	if (status === "in_grace") return "warning";
	if (status === "expired") return "danger";
	return "neutral";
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
	return "Household";
};

const getForwardingDescription = (forwardingActive: boolean): string => {
	if (forwardingActive) return "Forwarding address is active.";
	return "Forwarding address is being prepared for this household.";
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
	const createBillingPortalSession = useAction(
		api.billing_portal.createBillingPortalSession,
	);
	const [pendingAction, setPendingAction] = useState<
		"checkout" | "manage" | null
	>(null);
	const [message, setMessage] = useState<string | null>(null);
	const [selectedPeriod, setSelectedPeriod] =
		useState<BillingPeriod>("monthly");
	const [offeringPackages, setOfferingPackages] = useState<{
		monthly: RevenueCatPackageInfo | null;
		annual: RevenueCatPackageInfo | null;
	} | null>(null);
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

	const appUserId = currentUser?._id;
	const canLoadPrices = Boolean(
		publicKey && appUserId && access && access.plan !== "comp",
	);

	// Read live offering prices (monthly + annual) so the hero, plan picker and
	// "next payment" line show real amounts. Uses the signed-in user's id (which
	// is the RevenueCat app user id) so it has no side effects — unlike
	// `preparePurchase`, which reserves a trial claim.
	useEffect(() => {
		if (!canLoadPrices || !publicKey || !appUserId) return;
		let cancelled = false;
		void (async () => {
			try {
				const purchases = ensureRevenueCatPurchases({
					apiKey: publicKey,
					appUserId,
				});
				const packages = await getOfferingPackages(
					purchases,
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
	}, [canLoadPrices, publicKey, appUserId]);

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
		access.status === "none"
			? `Start ${TRIAL_LENGTH_DAYS}-day free trial`
			: "Resubscribe";
	const isManaged = isOwner && Boolean(access.managementUrl);

	const trialEnds = formatDate(access.trialEndsAt);
	const renewalDate = formatDate(access.currentPeriodEnd);
	const planLabel = getPlanLabel(access.plan);
	const forwardingDescription = getForwardingDescription(forwardingActive);

	const monthlyInfo = offeringPackages?.monthly ?? null;
	const annualInfo = offeringPackages?.annual ?? null;
	const monthlyPrice = monthlyInfo?.priceFormatted ?? MONTHLY_PRICE_FALLBACK;
	const annualPrice = annualInfo?.priceFormatted;
	const savingsPct =
		monthlyInfo && annualInfo
			? annualSavingsPercent(monthlyInfo.amountMicros, annualInfo.amountMicros)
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
	const daysLeft = trialDaysLeft(access.trialEndsAt);
	// Still entitled but set not to renew (canceled trial or paid plan): surface
	// "Canceling" on the pill instead of the plain status.
	const isCanceling =
		access.willRenew === false &&
		(access.status === "trialing" || access.status === "active");
	const pillTone: StatusTone = isCanceling
		? "warning"
		: statusTone(access.status);
	const pillLabel = isCanceling ? "Canceling" : statusLabels[access.status];

	const planCaps =
		isEntitled || access.plan === "comp" ? access.caps : HOUSEHOLD_PLAN_CAPS;
	const planLimits = getPlanLimits(planCaps);
	const planFeatures = [
		...PLAN_INCLUDED_FEATURES,
		...(access.partnerInvite ? [PARTNER_INVITE_FEATURE] : []),
	];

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
				: "The subscription is canceled.";
		}
		if (access.status === "expired") {
			return "Restore billing to reactivate forwarding and processing.";
		}
		const selected = priceForPeriod(selectedPeriod);
		const selectedAmount = selected.amount ?? monthlyPrice;
		return `Start your ${TRIAL_LENGTH_DAYS}-day free trial — then ${selectedAmount}/${selected.unit}. Cancel anytime.`;
	};

	const syncAccessSilently = async () =>
		await syncBillingState({ householdId: household._id });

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
			const rcPackage = await getPackage(
				purchases,
				prepared.offeringId,
				selectedPeriod,
			);
			trackEvent("billing_checkout_opened", {
				surface: "web",
				source: "settings",
				plan: access.plan,
				status: access.status,
				period: selectedPeriod,
			});
			await purchases.purchase({
				rcPackage,
				customerEmail: currentUser.email ?? undefined,
				metadata: { householdId: household._id },
			});
			const syncedAccess = await syncBillingState({
				householdId: household._id,
			});
			trackEvent("billing_checkout_completed", {
				surface: "web",
				source: "settings",
				period: selectedPeriod,
				resultingStatus: syncedAccess.status,
			});
			if (syncedAccess.status === "trialing") {
				setMessage("Your trial is active.");
			} else if (syncedAccess.status === "active") {
				setMessage("Your subscription is active.");
			}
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

	const handleManage = async () => {
		if (pendingAction) return;
		trackEvent("billing_manage_opened", {
			surface: "web",
			source: "settings",
		});

		// Pre-open a tab synchronously to preserve the user-gesture context, so the
		// portal isn't popup-blocked after we await the session request.
		const portalWindow = window.open("about:blank", "_blank");

		setPendingAction("manage");
		let targetUrl = access.managementUrl ?? null;
		try {
			const { portalUrl } = await createBillingPortalSession({
				householdId: household._id,
			});
			// Prefer the no-login Stripe billing-portal session. Falls back to the
			// RevenueCat management URL for App Store subscribers or when Stripe is
			// not configured (the action returns null in those cases).
			if (portalUrl) targetUrl = portalUrl;
		} catch {
			// Keep the RevenueCat management URL fallback.
		} finally {
			setPendingAction(null);
		}

		if (!targetUrl) {
			portalWindow?.close();
			return;
		}

		// Re-sync billing state when the user returns from the portal.
		let synced = false;
		let fallbackTimer: number | undefined;
		const syncOnce = () => {
			if (synced) return;
			synced = true;
			window.removeEventListener("focus", syncOnce);
			if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
			void syncAccessSilently().catch(() => {});
		};
		window.addEventListener("focus", syncOnce, { once: true });
		fallbackTimer = window.setTimeout(
			syncOnce,
			CUSTOMER_CENTER_SYNC_FALLBACK_MS,
		);

		if (portalWindow) {
			portalWindow.location.href = targetUrl;
		} else {
			window.open(targetUrl, "_blank", "noopener,noreferrer");
		}
	};

	return (
		<div className="space-y-6">
			<SettingsSection
				title="Billing"
				description="Manage trial, subscription, and access for this household."
			>
				<div className="space-y-4">
					<div className="rounded-xl border border-oat bg-surface p-5">
						<div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
							<div className="min-w-0 space-y-4">
								<div className="flex flex-wrap items-center gap-2">
									<span className="inline-flex items-center gap-1.5 rounded-full bg-sage-light px-2.5 py-1 text-xs font-medium text-sage-dark">
										<CreditCard className="h-3.5 w-3.5" />
										{planLabel}
									</span>
									<StatusPill tone={pillTone}>{pillLabel}</StatusPill>
									{isEntitled && access.billingPeriod ? (
										<span className="text-xs font-medium text-espresso-50">
											{formatPeriodLabel(access.billingPeriod)}
										</span>
									) : null}
								</div>

								<div>
									<div className="flex items-baseline gap-1.5">
										<span className="font-display text-3xl font-medium leading-none text-espresso">
											{access.plan === "comp"
												? "Complimentary"
												: heroPrice.amount}
										</span>
										{access.plan !== "comp" && heroPrice.amount ? (
											<span className="text-sm text-espresso-50">
												/ {heroPrice.unit}
											</span>
										) : null}
									</div>
									<p className="m-0 mt-2 max-w-2xl text-sm leading-relaxed text-espresso-50">
										{getStatusLine()}
									</p>
								</div>

								{canStartCheckout ? (
									<div className="flex flex-col gap-2">
										<div className="inline-flex w-fit rounded-full border border-oat bg-oat-light p-0.5">
											{(["monthly", "annual"] as const).map((period) => {
												const selected = selectedPeriod === period;
												return (
													<button
														key={period}
														type="button"
														aria-pressed={selected}
														onClick={() => setSelectedPeriod(period)}
														className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
															selected
																? "bg-surface text-espresso shadow-sm"
																: "text-espresso-50 hover:text-espresso"
														}`}
													>
														{period === "monthly" ? "Monthly" : "Annual"}
														{period === "annual" && savingsPct ? (
															<span className="rounded-full bg-sage-light px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-sage-dark">
																Save {savingsPct}%
															</span>
														) : null}
													</button>
												);
											})}
										</div>
									</div>
								) : null}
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
								{isManaged ? (
									<Button
										onClick={() => void handleManage()}
										disabled={pendingAction !== null}
										variant="outline"
										className="gap-1.5"
										size="sm"
									>
										<ExternalLink className="h-4 w-4" />
										{pendingAction === "manage"
											? "Opening..."
											: "Manage subscription"}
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
								Billing is managed by a household owner.
							</p>
						) : null}
						{message ? (
							<p className="m-0 mt-4 rounded-lg bg-oat-light px-3 py-2 text-xs text-espresso-50">
								{message}
							</p>
						) : null}
					</div>

					<div className="rounded-xl border border-oat bg-surface p-5">
						<p className="m-0 font-display text-base font-medium text-espresso">
							What&apos;s included
						</p>
						<div className="mt-4 grid gap-4 sm:grid-cols-3">
							{planLimits.map((limit) => (
								<div key={limit.label}>
									<p className="m-0 text-xs font-medium uppercase tracking-wide text-espresso-50">
										{limit.label}
									</p>
									<p className="m-0 mt-1 font-display text-xl font-medium text-espresso">
										{limit.value}
									</p>
								</div>
							))}
						</div>
						<ul className="m-0 mt-4 grid list-none gap-2 p-0 sm:grid-cols-2">
							{planFeatures.map((feature) => (
								<li
									key={feature}
									className="flex items-center gap-2 text-sm text-espresso"
								>
									<Check
										className="h-4 w-4 shrink-0 text-sage-dark"
										strokeWidth={2}
									/>
									{feature}
								</li>
							))}
						</ul>
					</div>

					<SettingsList>
						{access.billingPeriod ? (
							<SettingsRow
								title="Billing cycle"
								description="The interval your subscription renews on."
								action={
									<span className="text-xs font-medium text-espresso">
										{access.billingPeriod === "annual" ? "Annual" : "Monthly"}
									</span>
								}
							/>
						) : null}
						{isManaged ? (
							<SettingsRow
								title="Payment method"
								description="Update your card and billing details in the secure billing portal."
								action={
									<button
										type="button"
										onClick={() => void handleManage()}
										disabled={pendingAction !== null}
										className={`su-button ${settingsSmallButtonClass} gap-1.5`}
										data-size="sm"
										data-variant="outline"
									>
										<CreditCard className="h-3.5 w-3.5" />
										Manage
									</button>
								}
							/>
						) : null}
						{isManaged ? (
							<SettingsRow
								title="Billing history"
								description="View and download past invoices and receipts."
								action={
									<button
										type="button"
										onClick={() => void handleManage()}
										disabled={pendingAction !== null}
										className={`su-button ${settingsSmallButtonClass} gap-1.5`}
										data-size="sm"
										data-variant="outline"
									>
										<Receipt className="h-3.5 w-3.5" />
										View receipts
									</button>
								}
							/>
						) : null}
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
									<span className="inline-flex items-center gap-1.5 text-xs font-medium text-sage-dark">
										<CheckCircle2 className="h-3.5 w-3.5" />
										Ready
									</span>
								)
							}
						/>
						<SettingsRow
							title="About our pricing"
							description="Why Solenne is $9.99/month, in plain terms."
							action={
								<a
									href={marketingPricingNoteUrl()}
									target="_blank"
									rel="noopener noreferrer"
									onClick={() =>
										trackEvent("billing_pricing_note_clicked", {
											surface: "web",
											source: "settings",
										})
									}
									className={`su-button ${settingsSmallButtonClass} gap-1.5`}
									data-size="sm"
									data-variant="outline"
								>
									<ExternalLink className="h-3.5 w-3.5" />
									Learn more
								</a>
							}
						/>
						<SettingsRow
							title="Support"
							description="Questions about payment, access, or a comped household."
							action={
								<a
									href={`mailto:${SUPPORT_EMAIL}`}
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
