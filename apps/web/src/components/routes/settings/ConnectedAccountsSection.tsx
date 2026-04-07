import { api } from "@convex/_generated/api";
import { useQuery } from "convex/react";
import { ForwardingEmailRow } from "./ForwardingEmailRow";

const GmailIcon = () => (
	<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-label="Gmail">
		<path d="M2 6l10 7 10-7v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" fill="#EA4335" />
		<path d="M22 6l-10 7L2 6V4a2 2 0 012-2h16a2 2 0 012 2v2z" fill="#FBBC05" />
		<path d="M2 6l10 7V2H4a2 2 0 00-2 2v2z" fill="#34A853" />
		<path d="M22 6l-10 7V2h8a2 2 0 012 2v2z" fill="#4285F4" />
	</svg>
);

const GoogleCalendarIcon = () => (
	<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-label="Google Calendar">
		<rect
			x="3"
			y="4"
			width="18"
			height="18"
			rx="2"
			fill="#fff"
			stroke="#4285F4"
			strokeWidth="1.5"
		/>
		<rect x="3" y="4" width="18" height="5" rx="2" fill="#4285F4" />
		<rect x="7" y="12" width="3" height="3" rx="0.5" fill="#EA4335" />
		<rect x="14" y="12" width="3" height="3" rx="0.5" fill="#34A853" />
		<rect x="7" y="17" width="3" height="2" rx="0.5" fill="#FBBC05" />
		<rect x="14" y="17" width="3" height="2" rx="0.5" fill="#4285F4" />
	</svg>
);

const OutlookIcon = () => (
	<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-label="Outlook">
		<rect x="3" y="4" width="18" height="16" rx="2" fill="#0078D4" />
		<path
			d="M3 8l9 5 9-5"
			stroke="#fff"
			strokeWidth="1.5"
			strokeLinejoin="round"
		/>
		<ellipse cx="12" cy="14" rx="4" ry="3" fill="#fff" fillOpacity="0.2" />
	</svg>
);

const ICloudMailIcon = () => (
	<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-label="iCloud Mail">
		<rect x="3" y="4" width="18" height="16" rx="2" fill="#3478F6" />
		<path
			d="M3 7l9 6 9-6"
			stroke="#fff"
			strokeWidth="1.5"
			strokeLinejoin="round"
		/>
		<path
			d="M3 19l7-5M21 19l-7-5"
			stroke="#fff"
			strokeWidth="1.5"
			strokeLinecap="round"
		/>
	</svg>
);

const comingSoonIntegrations = [
	{
		icon: <GmailIcon />,
		name: "Gmail",
		description: "Automatically sync emails into action items.",
		iconBg:
			"bg-[linear-gradient(145deg,rgba(217,95,43,0.08),rgba(212,147,13,0.08))]",
	},
	{
		icon: <GoogleCalendarIcon />,
		name: "Google Calendar",
		description: "Sync calendar events and reminders.",
		iconBg: "bg-[rgba(66,133,244,0.08)]",
	},
	{
		icon: <OutlookIcon />,
		name: "Outlook",
		description: "Import emails and calendar from Microsoft 365.",
		iconBg: "bg-[rgba(0,120,212,0.08)]",
	},
	{
		icon: <ICloudMailIcon />,
		name: "iCloud Mail",
		description: "Bring in emails from your Apple Mail account.",
		iconBg: "bg-[rgba(52,120,246,0.08)]",
	},
];

export const ConnectedAccountsSection = () => {
	const household = useQuery(api.households.getCurrentHousehold);
	const forwardingInbox = useQuery(
		api.forwarding.getCurrentHouseholdForwardingInbox,
		household ? { householdId: household._id } : "skip",
	);
	const forwardingInboxState = household === null ? null : forwardingInbox;

	return (
		<section>
			<div className="mb-2 pl-1 font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--solenne-text-muted)]">
				Connected Accounts
			</div>
			<div className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-card shadow-[var(--solenne-card-shadow)]">
				<ForwardingEmailRow forwardingInbox={forwardingInboxState} />
				{comingSoonIntegrations.map((integration) => (
					<div
						key={integration.name}
						className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-b-0 md:px-[18px]"
					>
						<div
							className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] ${integration.iconBg}`}
						>
							{integration.icon}
						</div>
						<div className="min-w-0 flex-1">
							<p className="font-display text-sm font-semibold text-[var(--solenne-text-primary)]">
								{integration.name}
							</p>
							<p className="mt-0.5 text-xs text-[var(--solenne-text-muted)]">
								{integration.description}
							</p>
						</div>
						<span className="shrink-0 rounded-full border border-[rgba(138,138,138,0.16)] bg-[rgba(138,138,138,0.08)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--solenne-text-muted)]">
							Coming soon!
						</span>
					</div>
				))}
			</div>
		</section>
	);
};
