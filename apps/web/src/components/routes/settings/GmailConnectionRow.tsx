import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useAction } from "convex/react";
import { useState } from "react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { log } from "../../../lib/logger";

type GmailConnection =
	| {
			status: "disconnected";
	  }
	| {
			status: "active" | "paused" | "error" | "reauthRequired";
			sourceId: Id<"sources">;
			email: string;
			ingestionMode: "inbox" | "label" | "mailbox";
			ingestionLabelId?: string;
			lastSyncedAt?: number;
			initialBackfillCompletedAt?: number;
			watchExpirationAt?: number;
			lastError?: string;
			lastErrorAt?: number;
	  };

type GmailConnectionRowProps = {
	connection: GmailConnection | undefined;
	householdId: Id<"households"> | null;
};

function getConnectionMeta(
	connection: Exclude<GmailConnection, { status: "disconnected" }>,
) {
	if (connection.status === "paused") {
		return "Sync is paused. New messages will not be imported until you resume.";
	}

	if (connection.status === "reauthRequired") {
		return "Google needs you to reconnect this account before Solenne can keep syncing.";
	}

	if (connection.status === "error") {
		return (
			connection.lastError || "Gmail needs attention before sync can continue."
		);
	}

	if (!connection.initialBackfillCompletedAt) {
		return "Initial inbox sync is running in the background.";
	}

	if (connection.lastSyncedAt) {
		return `Last synced ${new Date(connection.lastSyncedAt).toLocaleString()}.`;
	}

	return "Connected and watching your inbox for new mail.";
}

function getStatusBadge(connection: GmailConnection | undefined) {
	if (connection === undefined) {
		return {
			label: "Loading",
			className:
				"border-[rgba(138,138,138,0.16)] bg-[rgba(138,138,138,0.08)] text-[var(--solenne-text-muted)]",
		};
	}

	switch (connection.status) {
		case "active":
			return connection.initialBackfillCompletedAt
				? {
						label: "Connected",
						className:
							"border-[rgba(74,140,94,0.22)] bg-[var(--solenne-green-soft)] text-[var(--solenne-green)]",
					}
				: {
						label: "Syncing",
						className:
							"border-[rgba(58,117,176,0.2)] bg-[var(--solenne-blue-soft)] text-[var(--solenne-blue)]",
					};
		case "paused":
			return {
				label: "Paused",
				className:
					"border-[rgba(212,147,13,0.22)] bg-[var(--solenne-amber-soft)] text-[var(--solenne-amber)]",
			};
		case "error":
		case "reauthRequired":
			return {
				label: "Needs attention",
				className:
					"border-[rgba(192,64,48,0.18)] bg-[rgba(192,64,48,0.08)] text-[var(--solenne-danger)]",
			};
		case "disconnected":
			return {
				label: "Not connected",
				className:
					"border-[rgba(138,138,138,0.16)] bg-[rgba(138,138,138,0.08)] text-[var(--solenne-text-muted)]",
			};
	}
}

export const GmailConnectionRow = ({
	connection,
	householdId,
}: GmailConnectionRowProps) => {
	const beginConnect = useAction(api.gmail_actions.beginConnect);
	const pauseSource = useAction(api.gmail_actions.pauseSource);
	const resumeSource = useAction(api.gmail_actions.resumeSource);
	const disconnectSource = useAction(api.gmail_actions.disconnectSource);
	const [pendingAction, setPendingAction] = useState<
		"connect" | "disconnect" | "pause" | "resume" | null
	>(null);
	const [error, setError] = useState<string | null>(null);

	const statusBadge = getStatusBadge(connection);
	const isDisconnected = connection?.status === "disconnected";
	const detail =
		connection === undefined
			? "Loading connection status…"
			: connection.status === "disconnected"
				? householdId
					? "Connect your Gmail inbox so Solenne can turn email into action items."
					: "Create or join a household before connecting Gmail."
				: connection.email;
	const meta =
		connection === undefined || connection.status === "disconnected"
			? null
			: getConnectionMeta(connection);

	const handleConnect = async () => {
		if (!householdId) return;

		setError(null);
		setPendingAction("connect");

		try {
			const redirectUrl = new URL("/settings", window.location.origin);
			redirectUrl.searchParams.set("gmail", "connected");
			const { authUrl } = await beginConnect({
				householdId,
				redirectTo: redirectUrl.toString(),
			});
			window.location.assign(authUrl);
		} catch (caught) {
			const message =
				caught instanceof Error
					? caught.message
					: "Failed to start Gmail connection.";
			setError(message);
			setPendingAction(null);
			log.error("Begin Gmail connect failed", { message });
		}
	};

	const handlePause = async () => {
		if (!connection || connection.status === "disconnected") return;

		setError(null);
		setPendingAction("pause");

		try {
			await pauseSource({ sourceId: connection.sourceId });
		} catch (caught) {
			const message =
				caught instanceof Error ? caught.message : "Failed to pause Gmail.";
			setError(message);
			log.error("Pause Gmail failed", {
				message,
				sourceId: connection.sourceId,
			});
		} finally {
			setPendingAction(null);
		}
	};

	const handleResume = async () => {
		if (!connection || connection.status === "disconnected") return;

		setError(null);
		setPendingAction("resume");

		try {
			await resumeSource({ sourceId: connection.sourceId });
		} catch (caught) {
			const message =
				caught instanceof Error ? caught.message : "Failed to resume Gmail.";
			setError(message);
			log.error("Resume Gmail failed", {
				message,
				sourceId: connection.sourceId,
			});
		} finally {
			setPendingAction(null);
		}
	};

	const handleDisconnect = async () => {
		if (!connection || connection.status === "disconnected") return;

		setError(null);
		setPendingAction("disconnect");

		try {
			await disconnectSource({ sourceId: connection.sourceId });
		} catch (caught) {
			const message =
				caught instanceof Error
					? caught.message
					: "Failed to disconnect Gmail.";
			setError(message);
			log.error("Disconnect Gmail failed", {
				message,
				sourceId: connection.sourceId,
			});
		} finally {
			setPendingAction(null);
		}
	};

	return (
		<div className="border-b border-[var(--border)] last:border-b-0">
			<div className="flex flex-col gap-4 px-4 py-4 md:px-[18px]">
				<div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
					<div className="flex min-w-0 items-start gap-3">
						<div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] bg-[linear-gradient(145deg,rgba(217,95,43,0.16),rgba(212,147,13,0.16))] font-display text-sm font-bold text-[var(--solenne-accent)]">
							G
						</div>
						<div className="min-w-0">
							<div className="flex flex-wrap items-center gap-2">
								<p className="font-display text-sm font-semibold text-[var(--solenne-text-primary)]">
									Gmail
								</p>
								<span
									className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.className}`}
								>
									{statusBadge.label}
								</span>
							</div>
							<p className="mt-1 text-sm text-[var(--solenne-text-secondary)]">
								{detail}
							</p>
							{meta && (
								<p className="mt-1 text-xs leading-5 text-[var(--solenne-text-muted)]">
									{meta}
								</p>
							)}
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-2 md:justify-end">
						{isDisconnected ? (
							<Button
								type="button"
								size="sm"
								onClick={() => void handleConnect()}
								disabled={!householdId || pendingAction === "connect"}
								className="bg-[var(--solenne-accent)] font-display text-white hover:bg-[var(--solenne-accent-hover)]"
							>
								{pendingAction === "connect" ? "Redirecting…" : "Connect Gmail"}
							</Button>
						) : (
							<>
								{connection?.status === "paused" ? (
									<Button
										type="button"
										size="sm"
										onClick={() => void handleResume()}
										disabled={pendingAction !== null}
										className="bg-[var(--solenne-accent)] font-display text-white hover:bg-[var(--solenne-accent-hover)]"
									>
										{pendingAction === "resume" ? "Resuming…" : "Resume"}
									</Button>
								) : connection?.status === "error" ||
									connection?.status === "reauthRequired" ? (
									<Button
										type="button"
										size="sm"
										onClick={() => void handleConnect()}
										disabled={pendingAction !== null}
										className="bg-[var(--solenne-accent)] font-display text-white hover:bg-[var(--solenne-accent-hover)]"
									>
										{pendingAction === "connect"
											? "Redirecting…"
											: "Reconnect Gmail"}
									</Button>
								) : (
									<Button
										type="button"
										size="sm"
										variant="outline"
										onClick={() => void handlePause()}
										disabled={pendingAction !== null}
										className="font-display"
									>
										{pendingAction === "pause" ? "Pausing…" : "Pause"}
									</Button>
								)}

								<AlertDialog>
									<AlertDialogTrigger asChild>
										<Button
											type="button"
											size="sm"
											variant="outline"
											disabled={pendingAction !== null}
											className="font-display text-[var(--solenne-danger)]"
										>
											Disconnect
										</Button>
									</AlertDialogTrigger>
									<AlertDialogContent>
										<AlertDialogHeader>
											<AlertDialogTitle className="font-display">
												Disconnect Gmail?
											</AlertDialogTitle>
											<AlertDialogDescription>
												Solenne will stop syncing new Gmail messages for this
												household. Previously imported items will stay in place.
											</AlertDialogDescription>
										</AlertDialogHeader>
										<AlertDialogFooter>
											<AlertDialogCancel className="font-display">
												Cancel
											</AlertDialogCancel>
											<AlertDialogAction
												onClick={() => void handleDisconnect()}
												disabled={pendingAction === "disconnect"}
												className="bg-[var(--solenne-danger)] font-display text-white hover:bg-[var(--solenne-danger)]/90"
											>
												{pendingAction === "disconnect"
													? "Disconnecting…"
													: "Disconnect Gmail"}
											</AlertDialogAction>
										</AlertDialogFooter>
									</AlertDialogContent>
								</AlertDialog>
							</>
						)}
					</div>
				</div>

				{error && (
					<div className="rounded-[var(--radius-sm)] border border-[rgba(192,64,48,0.16)] bg-[rgba(192,64,48,0.06)] px-3 py-2 text-xs text-[var(--solenne-danger)]">
						{error}
					</div>
				)}
			</div>
		</div>
	);
};
