import {
	AlertCircle,
	Check,
	CheckCircle2,
	ExternalLink,
	Loader2,
} from "lucide-react";
import { trackEvent } from "../../../lib/analytics";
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
	onSwitchToSimple: () => void;
};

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
	onSwitchToSimple,
}: AdvancedForwardingVerificationStepProps) => {
	const hasConfirmationLink = Boolean(gmailVerification?.confirmationUrl);
	const hasConfirmationCode = Boolean(gmailVerification?.confirmationCode);
	const isVerified = verificationState === "verified";

	return (
		<div className="mb-4">
			<div
				className={`rounded-xl border bg-surface p-5 transition-colors ${
					isVerified ? "border-sage/40" : "border-oat"
				}`}
			>
				<div className="mb-4 flex items-center gap-2.5">
					<span
						className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
							isVerified ? "bg-sage text-white" : "bg-sage-light text-sage-dark"
						}`}
					>
						{isVerified ? <Check className="h-3.5 w-3.5" /> : "1"}
					</span>
					<h2 className="m-0 font-display text-base font-medium text-espresso">
						Add forwarding address in Gmail
					</h2>
				</div>

				{!isVerified && (
					<>
						<div className="mb-4">
							<ForwardingAddressCard
								address={forwardingAddress}
								source="onboarding_advanced"
							/>
						</div>

						<div className="mb-4 space-y-2">
							<p className="m-0 text-sm text-espresso-75">In Gmail:</p>
							<ol className="m-0 space-y-1 pl-4 text-sm leading-relaxed text-espresso-50">
								<li>
									Go to{" "}
									<span className="font-medium text-espresso">
										Settings → Forwarding and POP/IMAP
									</span>
								</li>
								<li>
									Click{" "}
									<span className="font-medium text-espresso">
										Add a forwarding address
									</span>
								</li>
								<li>
									Paste{" "}
									<code className="rounded bg-oat-light px-1.5 py-0.5 text-xs text-espresso">
										{forwardingAddress}
									</code>
								</li>
								<li>
									Click{" "}
									<span className="font-medium text-espresso">
										Next → Proceed → OK
									</span>
								</li>
							</ol>
						</div>

						<a
							href="https://mail.google.com/mail/u/0/#settings"
							target="_blank"
							rel="noopener noreferrer"
							onClick={() =>
								trackEvent("gmail_setup_opened", {
									source: "onboarding_advanced",
								})
							}
							className="mb-4 inline-flex items-center gap-1.5 text-xs text-sage no-underline hover:text-sage-dark"
						>
							<ExternalLink className="h-3 w-3" />
							Open Gmail settings
						</a>
					</>
				)}

				{verificationState === "pending" && (
					<div className="border-oat border-t pt-3">
						<p className="m-0 mb-3 text-sm text-espresso-50">
							After you add the address in Gmail, click below so we can look for
							the verification.
						</p>
						<button
							type="button"
							onClick={onCheckVerification}
							className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-sage-dark"
						>
							I've added it — check for verification
						</button>
					</div>
				)}

				{verificationState === "waiting" && (
					<div className="border-oat border-t pt-3">
						<div className="flex items-center gap-3 py-2">
							<Loader2 className="h-5 w-5 animate-spin text-sage" />
							<div>
								<p className="m-0 text-sm font-medium text-espresso">
									Waiting for Gmail's confirmation…
								</p>
								<p className="m-0 mt-0.5 text-xs text-espresso-50">
									This usually takes a few seconds. We're checking for it now.
								</p>
							</div>
						</div>
					</div>
				)}

				{verificationState === "email-received" && (
					<div className="border-oat border-t pt-3">
						<div className="mb-4 flex items-start gap-3">
							<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sage" />
							<div>
								<p className="m-0 text-sm font-medium text-espresso">
									Confirmation email found!
								</p>
								<p className="m-0 mt-0.5 text-xs text-espresso-50">
									{hasConfirmationLink
										? "Gmail sent a confirmation link. Open it to verify, then come back here."
										: hasConfirmationCode
											? "Gmail sent a confirmation code. Paste it into Gmail to finish verification, then come back here."
											: "Gmail sent the forwarding verification email, but we could not extract the link automatically. Finish the confirmation from Gmail's forwarding settings, then come back here."}
								</p>
							</div>
						</div>

						{hasConfirmationCode && (
							<div className="mb-4 flex items-center gap-3 rounded-lg bg-oat-light px-4 py-3">
								<code className="min-w-0 flex-1 break-all font-mono text-sm text-espresso">
									{gmailVerification?.confirmationCode}
								</code>
								<CopyInline
									text={gmailVerification?.confirmationCode ?? ""}
									onCopy={() =>
										trackEvent("forwarding_address_copied", {
											kind: "confirmation_code",
											source: "onboarding_advanced",
										})
									}
								/>
							</div>
						)}

						<div className="flex flex-wrap items-center gap-2">
							{hasConfirmationLink && (
								<a
									href={gmailVerification?.confirmationUrl ?? "#"}
									onClick={(event) => {
										event.preventDefault();
										onConfirmLink();
									}}
									className="inline-flex items-center gap-2 rounded-lg bg-sage px-4 py-2.5 text-sm font-medium text-white no-underline transition-colors hover:bg-sage-dark"
								>
									{saving ? (
										<Loader2 className="h-4 w-4 animate-spin" />
									) : (
										<ExternalLink className="h-4 w-4" />
									)}
									{saving ? "Verifying…" : "Open confirmation link"}
								</a>
							)}

							{!hasConfirmationLink && (
								<a
									href="https://mail.google.com/mail/u/0/#settings"
									target="_blank"
									rel="noopener noreferrer"
									onClick={() =>
										trackEvent("gmail_setup_opened", {
											source: "onboarding_advanced",
										})
									}
									className="inline-flex items-center gap-2 rounded-lg border border-oat px-4 py-2.5 text-sm font-medium text-sage no-underline transition-colors hover:text-sage-dark"
								>
									<ExternalLink className="h-4 w-4" />
									Open Gmail settings
								</a>
							)}

							<button
								type="button"
								onClick={onMarkVerified}
								className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-oat bg-transparent px-4 py-2.5 text-sm font-medium text-espresso transition-colors hover:text-sage"
							>
								I've confirmed it in Gmail
							</button>
						</div>
					</div>
				)}

				{verificationState === "verified" && (
					<div className="flex items-center gap-2 text-sm font-medium text-sage">
						<CheckCircle2 className="h-4 w-4" />
						Forwarding verified — Gmail is connected to Solenne.
					</div>
				)}

				{verificationState === "error" && (
					<div className="border-oat border-t pt-3">
						<div className="mb-4 flex items-start gap-3 rounded-lg bg-type-deadline/5 p-3">
							<AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-type-deadline" />
							<div>
								<p className="m-0 text-sm font-medium text-type-deadline">
									Verification not found
								</p>
								<p className="m-0 mt-1 text-xs text-espresso-50">
									{errorMessage}
								</p>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<button
								type="button"
								onClick={onRetry}
								className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-sage-dark"
							>
								Try again
							</button>
							<button
								type="button"
								onClick={onSwitchToSimple}
								className="cursor-pointer rounded-lg border border-oat bg-transparent px-4 py-2.5 text-sm text-espresso-50 transition-colors hover:text-espresso"
							>
								Use simple forwarding instead
							</button>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};
