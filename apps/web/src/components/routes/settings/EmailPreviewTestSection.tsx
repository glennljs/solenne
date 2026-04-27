// TEMPORARY: remove this file (and convex/test_emails.ts) before shipping.
// Surfaces a button per notification email type so designs can be verified.

import { api } from "@convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { log } from "../../../lib/logger";
import { SettingsSection } from "./SettingsSection";

type PreviewType =
	| "welcome"
	| "invite"
	| "inviteAccepted"
	| "reviewAlert"
	| "ingestionReceipt"
	| "assignmentAlert"
	| "dueReminder"
	| "weeklyDigest";

const PREVIEWS: { id: PreviewType; label: string }[] = [
	{ id: "welcome", label: "Welcome" },
	{ id: "invite", label: "Invite" },
	{ id: "inviteAccepted", label: "Invite accepted" },
	{ id: "reviewAlert", label: "Needs review" },
	{ id: "ingestionReceipt", label: "Ingestion receipt" },
	{ id: "assignmentAlert", label: "Assignment alert" },
	{ id: "dueReminder", label: "Due reminder" },
	{ id: "weeklyDigest", label: "Weekly digest" },
];

export const EmailPreviewTestSection = () => {
	const send = useMutation(api.test_emails.sendTestNotificationEmail);
	const [pending, setPending] = useState<PreviewType | null>(null);
	const [status, setStatus] = useState<{
		type: PreviewType;
		ok: boolean;
		message: string;
	} | null>(null);

	const onClick = async (type: PreviewType) => {
		setPending(type);
		setStatus(null);
		try {
			const result = await send({ type });
			setStatus({
				type,
				ok: true,
				message: `Sent ${type} preview to ${result.sentTo}.`,
			});
		} catch (error) {
			log.error("Email preview send failed", {
				type,
				error: error instanceof Error ? error.message : String(error),
			});
			setStatus({
				type,
				ok: false,
				message: `Failed to send ${type}. Check the console.`,
			});
		} finally {
			setPending(null);
		}
	};

	return (
		<SettingsSection
			title="Email previews (temporary)"
			description="Send a test version of each notification email to your own address. Subjects are prefixed with [TEST]."
		>
			<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
				{PREVIEWS.map((preview) => {
					const isPending = pending === preview.id;
					return (
						<button
							key={preview.id}
							type="button"
							onClick={() => void onClick(preview.id)}
							disabled={pending !== null}
							className="rounded-lg border border-oat bg-surface px-3 py-2 text-left text-sm text-espresso transition hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
						>
							{isPending ? "Sending…" : preview.label}
						</button>
					);
				})}
			</div>
			{status ? (
				<p
					className={`mt-3 text-sm ${
						status.ok ? "text-espresso-50" : "text-red-700"
					}`}
				>
					{status.message}
				</p>
			) : null}
		</SettingsSection>
	);
};
