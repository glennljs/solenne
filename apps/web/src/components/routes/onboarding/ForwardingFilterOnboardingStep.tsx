import { api } from "@convex/_generated/api";
import { Badge, Button, Card } from "@solenne/ui";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { ArrowUpRight, Copy, MailCheck, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";

type GmailVerification = {
	messageId: string;
	receivedAt: number;
	subject?: string;
	fromAddress?: string;
	confirmationCode?: string;
	confirmationUrl?: string;
} | null;

type ForwardingFilterOnboardingStepProps = {
	householdName?: string;
	forwardingAddress?: string;
	gmailVerification: GmailVerification;
};

const FILTER_RULE_EXAMPLES = [
	{
		label: "Individual senders",
		value:
			"from:(schooloffice@example.edu OR principal@example.edu OR attendance@example.edu)",
	},
	{
		label: "School domains",
		value: "from:(@district.example OR @myschool.example)",
	},
];

export const ForwardingFilterOnboardingStep = ({
	householdName,
	forwardingAddress,
	gmailVerification,
}: ForwardingFilterOnboardingStepProps) => {
	const completeForwardingFilterStep = useMutation(
		api.onboarding.completeForwardingFilterStep,
	);
	const navigate = useNavigate();
	const [error, setError] = useState<string | null>(null);
	const [pendingOutcome, setPendingOutcome] = useState<
		"confirmed" | "skipped" | null
	>(null);
	const [copiedField, setCopiedField] = useState<"address" | "code" | null>(
		null,
	);
	const hasTrackedVerification = useRef(false);

	useEffect(() => {
		trackEvent("forwarding_filter_onboarding_viewed");
	}, []);

	useEffect(() => {
		if (!gmailVerification || hasTrackedVerification.current) return;
		hasTrackedVerification.current = true;
		trackEvent("forwarding_filter_verification_surfaced");
	}, [gmailVerification]);

	useEffect(() => {
		if (!copiedField) return;

		const timeout = window.setTimeout(() => {
			setCopiedField(null);
		}, 1500);

		return () => window.clearTimeout(timeout);
	}, [copiedField]);

	const handleCopy = async (
		value: string | undefined,
		field: "address" | "code",
	) => {
		if (!value) return;
		try {
			await navigator.clipboard.writeText(value);
			setCopiedField(field);
			if (field === "address") {
				trackEvent("forwarding_filter_address_copied");
			}
		} catch {
			// Clipboard access can fail; keep the value visible in the UI.
		}
	};

	const handleComplete = async (outcome: "confirmed" | "skipped") => {
		setError(null);
		setPendingOutcome(outcome);

		try {
			await completeForwardingFilterStep({ outcome });
			trackEvent(
				outcome === "confirmed"
					? "forwarding_filter_onboarding_confirmed"
					: "forwarding_filter_onboarding_skipped",
			);
			await navigate({ to: "/inbox" });
		} catch (err) {
			const message =
				err instanceof Error
					? err.message
					: "Failed to save forwarding setup status.";
			setError(message);
			log.error("Complete forwarding onboarding failed", { message, outcome });
			setPendingOutcome(null);
		}
	};

	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(212,180,112,0.18),transparent_34%),linear-gradient(180deg,rgba(255,252,246,0.96),rgba(255,255,255,1))]">
			<div className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-4 py-8 sm:px-6 lg:px-8">
				<div className="grid w-full gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.92fr)]">
					<Card
						padding="sm"
						className="overflow-hidden border-[rgba(142,106,56,0.18)] bg-white/95 shadow-[0_24px_80px_rgba(120,89,44,0.12)]"
					>
						<div className="border-b border-[rgba(142,106,56,0.12)] bg-[linear-gradient(135deg,rgba(250,243,228,0.95),rgba(255,255,255,0.9))] px-6 py-6">
							<div className="flex flex-wrap items-center gap-2">
								<Badge
									tone="neutral"
									className="border-[rgba(142,106,56,0.2)] bg-[rgba(255,255,255,0.8)] text-[rgba(104,76,35,1)]"
								>
									Creator setup
								</Badge>
								<Badge
									tone="success"
									className="bg-[rgba(219,241,227,0.75)] text-[rgba(40,107,64,1)]"
								>
									Gmail first
								</Badge>
							</div>
							<div className="space-y-2">
								<h1 className="font-[var(--ui-font-display)] text-3xl leading-tight text-[rgba(38,31,22,1)] sm:text-4xl">
									Route school email into Solenne before you open the inbox.
								</h1>
								<p className="max-w-2xl text-sm leading-6 text-[rgba(93,78,58,0.9)] sm:text-[15px]">
									{householdName
										? `${householdName} already has a forwarding inbox. Add it in Gmail, confirm the address from the message that arrives here, then forward school mail into Solenne.`
										: "Your household forwarding inbox is ready. Add it in Gmail, confirm the address from the message that arrives here, then forward school mail into Solenne."}
								</p>
							</div>
						</div>
						<div className="grid gap-6 px-6 py-6">
							<section className="rounded-2xl border border-[rgba(142,106,56,0.16)] bg-[linear-gradient(180deg,rgba(255,250,242,1),rgba(255,255,255,1))] p-5">
								<div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
									<div className="space-y-2">
										<p className="text-xs font-semibold uppercase tracking-[0.22em] text-[rgba(138,106,62,0.85)]">
											Household forwarding address
										</p>
										<p className="break-all rounded-xl bg-[rgba(255,255,255,0.85)] px-3 py-3 font-mono text-sm text-[rgba(48,38,26,1)] ring-1 ring-[rgba(142,106,56,0.12)]">
											{forwardingAddress ?? "Provisioning forwarding address…"}
										</p>
									</div>
									<Button
										type="button"
										variant="outline"
										onClick={() =>
											void handleCopy(forwardingAddress, "address")
										}
										disabled={!forwardingAddress}
										className="min-w-[150px] border-[rgba(142,106,56,0.18)] bg-white/90"
									>
										<Copy className="size-4" />
										{copiedField === "address" ? "Copied" : "Copy address"}
									</Button>
								</div>
							</section>

							<section className="grid gap-3">
								{[
									"Add this Solenne address under Gmail Settings > Forwarding and POP/IMAP.",
									"Wait for Gmail’s forwarding confirmation message to appear in Solenne.",
									"Use the code or link below to verify the address back in Gmail.",
									"Create a Gmail filter for school senders or domains and forward matching mail here.",
								].map((step, index) => (
									<div
										key={step}
										className="flex items-start gap-3 rounded-2xl border border-[rgba(142,106,56,0.12)] bg-white px-4 py-4"
									>
										<div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[rgba(212,180,112,0.18)] font-display text-sm font-semibold text-[rgba(118,85,41,1)]">
											{index + 1}
										</div>
										<p className="pt-1 text-sm leading-6 text-[rgba(61,50,36,0.94)]">
											{step}
										</p>
									</div>
								))}
							</section>

							<section className="grid gap-3">
								<div className="space-y-1">
									<p className="text-sm font-semibold text-[rgba(43,35,24,1)]">
										Example Gmail filter rules
									</p>
									<p className="text-sm leading-6 text-[var(--ui-color-espresso-50)]">
										Use these as starting points. Solenne does not save sender
										rules in this step.
									</p>
								</div>
								<div className="grid gap-3 md:grid-cols-2">
									{FILTER_RULE_EXAMPLES.map((example) => (
										<div
											key={example.label}
											className="rounded-2xl border border-dashed border-[rgba(142,106,56,0.18)] bg-[rgba(251,247,240,0.75)] p-4"
										>
											<p className="text-xs font-semibold uppercase tracking-[0.18em] text-[rgba(138,106,62,0.85)]">
												{example.label}
											</p>
											<p className="mt-3 font-mono text-[13px] leading-6 text-[rgba(64,50,31,1)]">
												{example.value}
											</p>
										</div>
									))}
								</div>
							</section>

							{error && (
								<div className="rounded-2xl border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_20%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_8%,white)] px-4 py-3 text-sm text-[var(--ui-color-type-deadline)]">
									{error}
								</div>
							)}

							<div className="flex flex-col gap-3 border-t border-[rgba(142,106,56,0.12)] pt-6 sm:flex-row sm:items-center sm:justify-between">
								<p className="text-sm leading-6 text-[var(--ui-color-espresso-50)]">
									This step is skippable. You can finish inbox setup later from
									Settings.
								</p>
								<div className="flex flex-col gap-3 sm:flex-row">
									<Button
										type="button"
										variant="outline"
										onClick={() => void handleComplete("skipped")}
										disabled={pendingOutcome !== null}
									>
										Skip for now
									</Button>
									<Button
										type="button"
										onClick={() => void handleComplete("confirmed")}
										disabled={pendingOutcome !== null}
										className="bg-[rgba(111,80,38,1)] text-white hover:bg-[rgba(94,68,33,1)]"
									>
										{pendingOutcome === "confirmed"
											? "Saving…"
											: "I've set this up"}
									</Button>
								</div>
							</div>
						</div>
					</Card>

					<div className="grid gap-5">
						<Card
							padding="lg"
							className="border-[rgba(72,132,96,0.16)] bg-[linear-gradient(180deg,rgba(248,254,250,1),rgba(255,255,255,1))] shadow-[0_18px_48px_rgba(46,106,76,0.08)]"
						>
							<div className="grid gap-3">
								<div className="flex items-center gap-2 text-[rgba(43,109,67,1)]">
									<MailCheck className="size-5" />
									<h2 className="text-lg font-semibold text-[rgba(34,83,52,1)]">
										Gmail verification
									</h2>
								</div>
								<p className="leading-6 text-[var(--ui-color-espresso-50)]">
									Solenne watches the forwarding inbox for Gmail’s confirmation
									email so you do not need to leave setup half-finished.
								</p>
							</div>
							<div className="mt-4 grid gap-4">
								{gmailVerification ? (
									<>
										<div className="rounded-2xl border border-[rgba(72,132,96,0.14)] bg-white p-4">
											<p className="text-xs font-semibold uppercase tracking-[0.18em] text-[rgba(67,124,88,0.82)]">
												Verification surfaced
											</p>
											<p className="mt-2 text-sm leading-6 text-[rgba(48,69,56,1)]">
												{gmailVerification.subject ??
													"Gmail forwarding confirmation"}
											</p>
											<p className="mt-1 text-xs text-[var(--ui-color-espresso-50)]">
												Received{" "}
												{new Date(
													gmailVerification.receivedAt,
												).toLocaleString()}
											</p>
											{gmailVerification.fromAddress && (
												<p className="mt-1 text-xs text-[var(--ui-color-espresso-50)]">
													From {gmailVerification.fromAddress}
												</p>
											)}
										</div>

										{gmailVerification.confirmationCode && (
											<div className="rounded-2xl border border-[rgba(72,132,96,0.14)] bg-white p-4">
												<p className="text-xs font-semibold uppercase tracking-[0.18em] text-[rgba(67,124,88,0.82)]">
													Confirmation code
												</p>
												<div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
													<p className="font-mono text-lg text-[rgba(31,61,44,1)]">
														{gmailVerification.confirmationCode}
													</p>
													<Button
														type="button"
														variant="outline"
														size="sm"
														onClick={() =>
															void handleCopy(
																gmailVerification.confirmationCode,
																"code",
															)
														}
													>
														<Copy className="size-4" />
														{copiedField === "code" ? "Copied" : "Copy code"}
													</Button>
												</div>
											</div>
										)}

										{gmailVerification.confirmationUrl && (
											<Button
												type="button"
												className="w-full"
												onClick={() =>
													window.open(
														gmailVerification.confirmationUrl,
														"_blank",
														"noopener,noreferrer",
													)
												}
											>
												Open Gmail confirmation link
												<ArrowUpRight className="size-4" />
											</Button>
										)}
									</>
								) : (
									<div className="rounded-2xl border border-dashed border-[rgba(72,132,96,0.2)] bg-white/70 p-5 text-sm leading-6 text-[var(--ui-color-espresso-50)]">
										Once Gmail sends the forwarding confirmation email, the code
										or link will appear here instead of landing in your normal
										inbox review flow.
									</div>
								)}
							</div>
						</Card>

						<Card
							padding="lg"
							className="border-[rgba(53,95,159,0.15)] bg-[linear-gradient(180deg,rgba(247,250,255,1),rgba(255,255,255,1))]"
						>
							<div className="grid gap-3">
								<div className="flex items-center gap-2 text-[rgba(53,95,159,1)]">
									<ShieldCheck className="size-5" />
									<h2 className="text-lg font-semibold text-[rgba(35,63,106,1)]">
										What Solenne does here
									</h2>
								</div>
							</div>
							<div className="mt-4 grid gap-3 text-sm leading-6 text-[rgba(52,67,91,0.92)]">
								<p>
									Gmail forwarding verification emails are surfaced here and
									kept out of your action-review pipeline.
								</p>
								<p>
									Only school mail you choose to forward later should flow into
									the shared household inbox.
								</p>
							</div>
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
};
