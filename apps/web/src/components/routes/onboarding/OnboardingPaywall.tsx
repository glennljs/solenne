import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { REVENUECAT_DEFAULT_OFFERING_ID } from "@solenne/constants";
import { Button, Card } from "@solenne/ui";
import { useAction, useMutation } from "convex/react";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import {
	annualSavingsPercent,
	type BillingPeriod,
	MONTHLY_PRICE_FALLBACK,
	PLAN_INCLUDED_FEATURES,
	TRIAL_LENGTH_DAYS,
} from "../../../lib/billingPlan";
import {
	ensureRevenueCatPurchases,
	getOfferingPackages,
	getPackage,
	getRevenueCatErrorMessage,
	getRevenueCatWebBillingKey,
	isRevenueCatUserCancelledError,
	type RevenueCatPackageInfo,
} from "../../../lib/revenueCatWeb";
import { Logo } from "../../shell/Logo";

type OnboardingPaywallProps = {
	householdId: Id<"households">;
	appUserId: string;
	customerEmail?: string;
	onDone: () => void;
};

// Final, skippable web onboarding step (owners of non-entitled households only —
// see the onboarding route). Reuses the same checkout flow as the billing
// settings section. Starting the trial or tapping "Maybe later" marks the paywall
// seen and lands the owner in the inbox; skippers see a read-only banner there.
export const OnboardingPaywall = ({
	householdId,
	appUserId,
	customerEmail,
	onDone,
}: OnboardingPaywallProps) => {
	const preparePurchase = useMutation(api.billing.preparePurchase);
	const syncBillingState = useAction(api.billing.syncCurrentUserBillingState);
	const markPaywallSeen = useMutation(api.users.markOnboardingPaywallSeen);

	const [isWorking, setIsWorking] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [selectedPeriod, setSelectedPeriod] =
		useState<BillingPeriod>("monthly");
	const [offeringPackages, setOfferingPackages] = useState<{
		monthly: RevenueCatPackageInfo | null;
		annual: RevenueCatPackageInfo | null;
	} | null>(null);

	const publicKey = getRevenueCatWebBillingKey();

	useEffect(() => {
		trackEvent("onboarding_paywall_viewed", { surface: "web" });
	}, []);

	// Read live offering prices so the hero shows real amounts; harmless side-effect
	// free read (unlike preparePurchase, which reserves a trial claim).
	useEffect(() => {
		if (!publicKey || !appUserId) return;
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
	}, [publicKey, appUserId]);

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
	): { amount: string; unit: string } =>
		period === "annual"
			? { amount: annualPrice ?? monthlyPrice, unit: "year" }
			: { amount: monthlyPrice, unit: "month" };
	const heroPrice = priceForPeriod(selectedPeriod);

	const handleSkip = async () => {
		if (isWorking) return;
		trackEvent("onboarding_paywall_skipped", { surface: "web" });
		await markPaywallSeen({}).catch(() => {});
		onDone();
	};

	const handleStartCheckout = async () => {
		if (isWorking || !publicKey) return;
		setIsWorking(true);
		setMessage(null);
		try {
			const prepared = await preparePurchase({ householdId });
			const purchases = ensureRevenueCatPurchases({
				apiKey: publicKey,
				appUserId: prepared.appUserId,
			});
			const rcPackage = await getPackage(
				purchases,
				prepared.offeringId,
				selectedPeriod,
			);
			trackEvent("billing_checkout_opened", {
				surface: "web",
				source: "onboarding",
				plan: "none",
				status: "none",
				period: selectedPeriod,
			});
			await purchases.purchase({
				rcPackage,
				customerEmail,
				metadata: { householdId },
			});
			const synced = await syncBillingState({ householdId });
			trackEvent("billing_checkout_completed", {
				surface: "web",
				source: "onboarding",
				period: selectedPeriod,
				resultingStatus: synced.status,
			});
			await markPaywallSeen({});
			onDone();
		} catch (error) {
			if (isRevenueCatUserCancelledError(error)) {
				trackEvent("billing_checkout_canceled", {
					surface: "web",
					source: "onboarding",
				});
			} else {
				const errorMessage = getRevenueCatErrorMessage(error);
				trackEvent("billing_checkout_failed", {
					surface: "web",
					source: "onboarding",
					error: errorMessage,
				});
				setMessage(errorMessage);
			}
		} finally {
			setIsWorking(false);
		}
	};

	return (
		<div className="flex min-h-screen flex-col bg-cream">
			<header className="flex h-16 items-center justify-between border-oat border-b px-6 md:px-8">
				<Logo size="sm" />
				<span className="text-espresso-50 text-xs uppercase tracking-[0.2em]">
					Almost there
				</span>
			</header>

			<main className="flex flex-1 items-start justify-center px-6 py-12 md:px-8 md:py-16">
				<div className="w-full max-w-md">
					<p className="font-mono text-[11px] uppercase tracking-[0.18em] text-sage-dark">
						{TRIAL_LENGTH_DAYS}-day free trial
					</p>
					<h1 className="mt-2 font-display text-3xl text-espresso">
						Let Solenne catch every email
					</h1>
					<p className="mt-3 text-sm leading-6 text-espresso-75">
						Start your free trial to turn forwarded emails into reminders,
						events, and tasks for your household. Free for {TRIAL_LENGTH_DAYS}{" "}
						days, then {heroPrice.amount}/{heroPrice.unit}. Cancel anytime.
						Until you start, Solenne stays read-only.
					</p>

					<Card padding="lg" className="mt-6">
						<div className="inline-flex self-start rounded-full border border-oat bg-oat-light p-[2px]">
							{(["monthly", "annual"] as const).map((period) => {
								const selected = selectedPeriod === period;
								return (
									<button
										key={period}
										type="button"
										onClick={() => setSelectedPeriod(period)}
										className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium ${
											selected ? "bg-surface text-espresso" : "text-espresso-50"
										}`}
									>
										{period === "monthly" ? "Monthly" : "Annual"}
										{period === "annual" && savingsPct ? (
											<span className="rounded-full bg-sage-light px-1.5 py-[1px] text-[10px] text-sage-dark">
												Save {savingsPct}%
											</span>
										) : null}
									</button>
								);
							})}
						</div>

						<div className="mt-4 flex items-baseline gap-1">
							<span className="font-display text-3xl text-espresso">
								{heroPrice.amount}
							</span>
							<span className="text-sm text-espresso-50">
								/ {heroPrice.unit}
							</span>
						</div>

						<ul className="mt-4 space-y-2">
							{PLAN_INCLUDED_FEATURES.map((feature) => (
								<li
									key={feature}
									className="flex items-start gap-2 text-sm text-espresso-75"
								>
									<Check className="mt-0.5 h-4 w-4 shrink-0 text-sage-dark" />
									{feature}
								</li>
							))}
						</ul>

						{message ? (
							<div className="mt-4 rounded-lg bg-oat-light px-3 py-2 text-[13px] text-espresso-50">
								{message}
							</div>
						) : null}

						<Button
							className="mt-5 w-full"
							size="lg"
							disabled={isWorking || !publicKey}
							onClick={() => void handleStartCheckout()}
						>
							{isWorking
								? "Starting…"
								: `Start ${TRIAL_LENGTH_DAYS}-day free trial`}
						</Button>

						{!publicKey ? (
							<p className="mt-3 text-[12px] leading-5 text-espresso-50">
								Subscriptions aren't available right now. You can continue and
								start your trial later from Settings.
							</p>
						) : null}

						<button
							type="button"
							disabled={isWorking}
							onClick={() => void handleSkip()}
							className="mt-3 w-full text-center text-sm font-medium text-espresso-50 hover:text-espresso cursor-pointer"
						>
							Maybe later
						</button>
					</Card>
				</div>
			</main>
		</div>
	);
};
