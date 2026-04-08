import type { Id } from "@convex/_generated/dataModel";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type ForwardingInbox =
	| undefined
	| null
	| {
			status: "active" | "error";
			sourceId: Id<"sources">;
			forwardingAddress: string;
			lastReceivedAt?: number;
			lastError?: string;
			lastErrorAt?: number;
	  };

type ForwardingEmailRowProps = {
	forwardingInbox: ForwardingInbox;
};

function getStatusBadge(forwardingInbox: ForwardingInbox) {
	if (forwardingInbox === undefined) {
		return {
			label: "Loading",
			className:
				"border-[rgba(138,138,138,0.16)] bg-[rgba(138,138,138,0.08)] text-[var(--solenne-text-muted)]",
		};
	}

	if (forwardingInbox === null) {
		return {
			label: "Not ready",
			className:
				"border-[rgba(212,147,13,0.22)] bg-[var(--solenne-amber-soft)] text-[var(--solenne-amber)]",
		};
	}

	if (forwardingInbox.status === "error") {
		return {
			label: "Needs attention",
			className:
				"border-[rgba(192,64,48,0.18)] bg-[rgba(192,64,48,0.08)] text-[var(--solenne-danger)]",
		};
	}

	return {
		label: "Active",
		className:
			"border-[rgba(74,140,94,0.22)] bg-[var(--solenne-green-soft)] text-[var(--solenne-green)]",
	};
}

function getMeta(forwardingInbox: Exclude<ForwardingInbox, undefined | null>) {
	if (forwardingInbox.status === "error") {
		return "Inbound forwarding needs attention before Solenne can receive new mail.";
	}

	if (forwardingInbox.lastReceivedAt) {
		return `Last received ${new Date(forwardingInbox.lastReceivedAt).toLocaleString()}.`;
	}

	return "Forward household emails here and Solenne will ingest them automatically.";
}

export const ForwardingEmailRow = ({
	forwardingInbox,
}: ForwardingEmailRowProps) => {
	const navigate = useNavigate();
	const [copied, setCopied] = useState(false);
	const statusBadge = getStatusBadge(forwardingInbox);

	const forwardingAddress =
		forwardingInbox && "forwardingAddress" in forwardingInbox
			? forwardingInbox.forwardingAddress
			: null;

	const detail =
		forwardingInbox === undefined
			? "Loading forwarding inbox…"
			: forwardingInbox === null
				? "Your household forwarding inbox will appear here after setup."
				: forwardingInbox.forwardingAddress;

	const meta =
		forwardingInbox === undefined
			? "Forward school and household emails here."
			: forwardingInbox === null
				? "Create a household to generate a forwarding address."
				: getMeta(forwardingInbox);

	useEffect(() => {
		if (!copied) return;

		const timeout = window.setTimeout(() => {
			setCopied(false);
		}, 1500);

		return () => window.clearTimeout(timeout);
	}, [copied]);

	const handleCopy = async () => {
		if (!forwardingAddress) return;

		try {
			await navigator.clipboard.writeText(forwardingAddress);
			setCopied(true);
		} catch {
			// Clipboard access can fail in some browsers or contexts. The row still renders the address.
		}
	};

	const handleOpenSetup = async () => {
		await navigate({
			to: "/onboarding",
			search: {
				step: "forwarding-filter",
				tab: undefined,
				invite: undefined,
				inviteStatus: undefined,
			},
		});
	};

	return (
		<div className="border-b border-[var(--border)] last:border-b-0">
			<div className="flex flex-col gap-4 px-4 py-4 md:px-[18px]">
				<div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
					<div className="flex min-w-0 items-start gap-3">
						<div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] bg-[linear-gradient(145deg,rgba(74,140,94,0.16),rgba(58,117,176,0.12))] font-display text-sm font-bold text-[var(--solenne-green)]">
							@
						</div>
						<div className="min-w-0">
							<div className="flex flex-wrap items-center gap-2">
								<p className="font-display text-sm font-semibold text-[var(--solenne-text-primary)]">
									Forwarding Email
								</p>
								<span
									className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.className}`}
								>
									{statusBadge.label}
								</span>
							</div>
							<p className="mt-1 break-all font-mono text-[13px] text-[var(--solenne-text-secondary)]">
								{detail}
							</p>
							<p className="mt-1 text-xs leading-5 text-[var(--solenne-text-muted)]">
								{meta}
							</p>
							{forwardingInbox?.status === "error" &&
								forwardingInbox.lastError && (
									<div className="mt-2 rounded-[var(--radius-sm)] border border-[rgba(192,64,48,0.16)] bg-[rgba(192,64,48,0.06)] px-3 py-2 text-xs text-[var(--solenne-danger)]">
										{forwardingInbox.lastError}
									</div>
								)}
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-2 md:justify-end">
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => void handleOpenSetup()}
							disabled={!forwardingAddress}
							className="font-display"
						>
							Open setup
						</Button>
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => void handleCopy()}
							disabled={!forwardingAddress}
							className="font-display"
						>
							{copied ? "Copied" : "Copy address"}
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
};
