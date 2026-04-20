import {
	AlertCircle,
	ArrowLeft,
	ArrowRight,
	Check,
	CheckCircle2,
	ChevronDown,
	ChevronUp,
	ExternalLink,
	Loader2,
	Mail,
	Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { CopyInline } from "./CopyInline";

type GmailVerification = {
	messageId: string;
	receivedAt: number;
	subject?: string;
	fromAddress?: string;
	confirmationCode?: string;
	confirmationUrl?: string;
} | null;

type AdvancedForwardingProps = {
	forwardingAddress?: string;
	gmailVerification: GmailVerification;
	onBack: () => void;
	onComplete: () => void;
	onSkip: () => void;
	onSwitchToSimple: () => void;
};

type VerificationState =
	| "pending"
	| "waiting"
	| "code-received"
	| "link-received"
	| "verified"
	| "error";
type FilterState = "not-started" | "in-progress" | "done";

const FALLBACK_FORWARDING_ADDRESS = "lee-family@solenne.app";

function getVerificationState(
	gmailVerification: GmailVerification,
): VerificationState {
	if (gmailVerification?.confirmationCode) return "code-received";
	if (gmailVerification?.confirmationUrl) return "link-received";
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
	const [verificationState, setVerificationState] = useState<VerificationState>(
		() => getVerificationState(gmailVerification),
	);
	const [filterState, setFilterState] = useState<FilterState>("not-started");
	const [confirmationCode, setConfirmationCode] = useState(
		gmailVerification?.confirmationCode ?? "",
	);
	const [codeInput, setCodeInput] = useState("");
	const [saving, setSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const [filterExpanded, setFilterExpanded] = useState(false);

	useEffect(() => {
		if (!gmailVerification) return;
		if (gmailVerification.confirmationCode) {
			setConfirmationCode(gmailVerification.confirmationCode);
			setVerificationState("code-received");
			return;
		}
		if (gmailVerification.confirmationUrl) {
			setVerificationState("link-received");
		}
	}, [gmailVerification]);

	const handleSendVerification = () => {
		setErrorMessage("");
		if (gmailVerification?.confirmationCode) {
			setConfirmationCode(gmailVerification.confirmationCode);
			setVerificationState("code-received");
			return;
		}
		if (gmailVerification?.confirmationUrl) {
			setVerificationState("link-received");
			return;
		}
		setVerificationState("waiting");
	};

	const handleVerifyCode = () => {
		if (!codeInput.trim()) {
			setErrorMessage("Please enter the confirmation code.");
			return;
		}
		setErrorMessage("");
		setSaving(true);
		window.setTimeout(() => {
			if (codeInput === confirmationCode) {
				setVerificationState("verified");
			} else {
				setErrorMessage("That code doesn't match. Check Gmail and try again.");
			}
			setSaving(false);
		}, 1500);
	};

	const handleConfirmLink = () => {
		setSaving(true);
		if (gmailVerification?.confirmationUrl) {
			window.open(
				gmailVerification.confirmationUrl,
				"_blank",
				"noopener,noreferrer",
			);
		}
		window.setTimeout(() => {
			setVerificationState("verified");
			setSaving(false);
		}, 2000);
	};

	const isVerified = verificationState === "verified";

	return (
		<div className="animate-fade-in mx-auto max-w-xl">
			<button
				type="button"
				onClick={onBack}
				className="mb-6 inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent text-sm text-espresso-50 transition-colors hover:text-espresso"
			>
				<ArrowLeft className="h-4 w-4" />
				Back to options
			</button>

			<div className="mb-6 flex items-center gap-3">
				<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-oat-light">
					<Zap className="h-5 w-5 text-espresso-75" />
				</div>
				<div>
					<h1 className="m-0 font-display text-xl font-medium text-espresso md:text-2xl">
						Automated Gmail forwarding
					</h1>
					<p className="m-0 text-sm text-espresso-50">
						Set it up once, school emails flow in automatically
					</p>
				</div>
			</div>

			<div className="mb-4">
				<div
					className={`rounded-xl border bg-surface p-5 transition-colors ${
						isVerified ? "border-sage/40" : "border-oat"
					}`}
				>
					<div className="mb-4 flex items-center gap-2.5">
						<span
							className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
								isVerified
									? "bg-sage text-white"
									: "bg-sage-light text-sage-dark"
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
							<div className="mb-4 flex items-center gap-3 rounded-lg bg-oat-light px-4 py-3">
								<code className="flex-1 font-mono text-sm text-espresso">
									{forwardingAddress}
								</code>
								<CopyInline text={forwardingAddress} />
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
								href="https://mail.google.com/mail/u/0/#settings/fwdandpop"
								target="_blank"
								rel="noopener noreferrer"
								className="mb-4 inline-flex items-center gap-1.5 text-xs text-sage no-underline hover:text-sage-dark"
							>
								<ExternalLink className="h-3 w-3" />
								Open Gmail forwarding settings
							</a>
						</>
					)}

					{verificationState === "pending" && (
						<div className="border-oat border-t pt-3">
							<p className="m-0 mb-3 text-sm text-espresso-50">
								After you add the address in Gmail, click below so we can look
								for the verification.
							</p>
							<button
								type="button"
								onClick={handleSendVerification}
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

					{verificationState === "code-received" && (
						<div className="border-oat border-t pt-3">
							<div className="mb-4 flex items-start gap-3">
								<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sage" />
								<div>
									<p className="m-0 text-sm font-medium text-espresso">
										Confirmation email found!
									</p>
									<p className="m-0 mt-0.5 text-xs text-espresso-50">
										Gmail sent a confirmation code. Enter it below, or find it
										in Gmail's forwarding settings.
									</p>
								</div>
							</div>

							<div className="mb-4 flex items-center gap-3 rounded-lg bg-sage-light/50 px-4 py-3">
								<Mail className="h-4 w-4 shrink-0 text-sage-dark" />
								<p className="m-0 text-sm text-sage-dark">
									Solenne found the code:{" "}
									<span className="font-mono font-semibold">
										{confirmationCode}
									</span>
								</p>
								<CopyInline text={confirmationCode} />
							</div>

							<div className="flex items-center gap-2">
								<input
									type="text"
									value={codeInput}
									onChange={(event) => {
										setCodeInput(event.target.value);
										setErrorMessage("");
									}}
									placeholder="Enter confirmation code"
									className="flex-1 rounded-lg border border-oat bg-surface px-3 py-2.5 font-[inherit] text-sm text-espresso transition-all placeholder:text-stone focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/20"
								/>
								<button
									type="button"
									onClick={handleVerifyCode}
									disabled={saving}
									className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-sage-dark disabled:opacity-60"
								>
									{saving ? (
										<Loader2 className="h-4 w-4 animate-spin" />
									) : (
										"Verify"
									)}
								</button>
							</div>

							{errorMessage && (
								<div className="mt-3 flex items-center gap-2 text-sm text-type-deadline">
									<AlertCircle className="h-4 w-4 shrink-0" />
									<span>{errorMessage}</span>
								</div>
							)}
						</div>
					)}

					{verificationState === "link-received" && (
						<div className="border-oat border-t pt-3">
							<div className="mb-4 flex items-start gap-3">
								<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sage" />
								<div>
									<p className="m-0 text-sm font-medium text-espresso">
										Confirmation email found!
									</p>
									<p className="m-0 mt-0.5 text-xs text-espresso-50">
										Gmail sent a confirmation link. Click it to verify, then
										come back here.
									</p>
								</div>
							</div>

							<a
								href={gmailVerification?.confirmationUrl ?? "#"}
								onClick={(event) => {
									event.preventDefault();
									handleConfirmLink();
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
									onClick={() => {
										setVerificationState("pending");
										setErrorMessage("");
									}}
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

			<div className="mb-4">
				<div
					className={`rounded-xl border bg-surface p-5 transition-colors ${
						filterState === "done"
							? "border-sage/40"
							: isVerified
								? "border-oat"
								: "pointer-events-none border-oat opacity-50"
					}`}
				>
					<div className="mb-2 flex items-center gap-2.5">
						<span
							className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
								filterState === "done"
									? "bg-sage text-white"
									: isVerified
										? "bg-sage-light text-sage-dark"
										: "bg-oat-light text-espresso-50"
							}`}
						>
							{filterState === "done" ? <Check className="h-3.5 w-3.5" /> : "2"}
						</span>
						<h2 className="m-0 font-display text-base font-medium text-espresso">
							Create Gmail filters
						</h2>
					</div>

					<p className="m-0 mb-4 text-sm text-espresso-50">
						Set up filters so matching emails automatically forward to Solenne.
					</p>

					{filterState !== "done" && (
						<>
							<button
								type="button"
								onClick={() => setFilterExpanded(!filterExpanded)}
								className="mb-3 flex cursor-pointer items-center gap-2 border-none bg-transparent p-0 text-sm text-sage hover:text-sage-dark"
							>
								{filterExpanded ? (
									<ChevronUp className="h-4 w-4" />
								) : (
									<ChevronDown className="h-4 w-4" />
								)}
								{filterExpanded ? "Hide" : "Show"} filter examples
							</button>

							{filterExpanded && (
								<div className="mb-4 space-y-3 rounded-lg bg-oat-light/60 p-4">
									<p className="m-0 text-xs font-medium text-espresso">
										Example filters for school emails:
									</p>
									<div className="space-y-2">
										{[
											{
												from: "from:@lincolnelementary.edu",
												desc: "All emails from Lincoln Elementary",
											},
											{
												from: "from:coach.williams@gmail.com",
												desc: "Emails from Coach Williams",
											},
											{
												from: 'subject:(newsletter OR "school update")',
												desc: 'Emails with "newsletter" or "school update" in subject',
											},
										].map((filter) => (
											<div
												key={filter.from}
												className="rounded-lg border border-oat bg-surface px-3 py-2"
											>
												<code className="block font-mono text-xs text-espresso">
													{filter.from}
												</code>
												<span className="text-xs text-espresso-50">
													{filter.desc}
												</span>
											</div>
										))}
									</div>
									<div className="space-y-1 text-xs text-espresso-50">
										<p className="m-0">
											In Gmail, search for the filter criteria, then:
										</p>
										<p className="m-0">
											Click the filter icon →{" "}
											<span className="font-medium text-espresso">
												Create filter
											</span>{" "}
											→ Check{" "}
											<span className="font-medium text-espresso">
												Forward it to {forwardingAddress}
											</span>
										</p>
									</div>
								</div>
							)}

							<div className="flex items-center gap-2">
								<button
									type="button"
									onClick={() => setFilterState("done")}
									className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-sage-dark"
								>
									I've set up my filters
									<Check className="h-4 w-4" />
								</button>
								<a
									href="https://mail.google.com/mail/u/0/#settings/filters"
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-1.5 rounded-lg border border-oat px-3 py-2.5 text-xs text-sage no-underline hover:text-sage-dark"
								>
									<ExternalLink className="h-3 w-3" />
									Open Gmail filters
								</a>
							</div>
						</>
					)}

					{filterState === "done" && (
						<div className="flex items-center gap-2 text-sm font-medium text-sage">
							<CheckCircle2 className="h-4 w-4" />
							Filters configured — matching emails will forward automatically.
						</div>
					)}
				</div>
			</div>

			<div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
				<button
					type="button"
					onClick={onComplete}
					disabled={!isVerified}
					className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-none bg-sage px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
				>
					Finish setup
					<ArrowRight className="h-4 w-4" />
				</button>
				<button
					type="button"
					onClick={onSkip}
					className="cursor-pointer border-none bg-transparent text-sm text-espresso-50 transition-colors hover:text-espresso"
				>
					Skip for now — I'll finish later
				</button>
			</div>

			<div className="mt-6 flex items-center gap-3 border-oat border-t pt-6">
				<Mail className="h-4 w-4 shrink-0 text-espresso-50" />
				<p className="m-0 text-sm text-espresso-50">
					Too much setup?{" "}
					<button
						type="button"
						onClick={onSwitchToSimple}
						className="cursor-pointer border-none bg-transparent p-0 font-medium text-sm text-sage underline decoration-sage/30 hover:text-sage-dark hover:decoration-sage"
					>
						Switch to simple forwarding
					</button>
				</p>
			</div>
		</div>
	);
};
