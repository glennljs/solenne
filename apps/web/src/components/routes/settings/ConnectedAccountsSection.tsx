type AccountStatus = "connected" | "synced" | "not_connected";

interface ConnectedAccount {
	name: string;
	detail: string;
	icon: string;
	status: AccountStatus;
}

const accounts: ConnectedAccount[] = [
	{ name: "Gmail", detail: "glenn@gmail.com", icon: "📧", status: "connected" },
	{ name: "Outlook", detail: "Not connected", icon: "📨", status: "not_connected" },
	{
		name: "Google Calendar",
		detail: "glenn@gmail.com",
		icon: "📅",
		status: "synced",
	},
];

function StatusBadge({ status }: { status: AccountStatus }) {
	if (status === "connected") {
		return (
			<span className="text-xs font-medium text-[var(--solenne-success)] border border-[var(--solenne-success)]/30 rounded-full px-2.5 py-0.5">
				Connected
			</span>
		);
	}
	if (status === "synced") {
		return (
			<span className="text-xs font-medium text-[var(--solenne-success)] border border-[var(--solenne-success)]/30 rounded-full px-2.5 py-0.5">
				Synced
			</span>
		);
	}
	return null;
}

export function ConnectedAccountsSection() {
	return (
		<section>
			<div className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--solenne-text-muted)] mb-2 pl-1">
				Connected Accounts
			</div>
			<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] shadow-[var(--solenne-card-shadow)] overflow-hidden">
				{accounts.map((account, i) => (
					<button
						key={account.name}
						type="button"
						className={`flex justify-between items-center w-full px-4 md:px-[18px] py-3.5 cursor-pointer transition-colors duration-150 hover:bg-[var(--background)] active:bg-[var(--muted)] text-left${i < accounts.length - 1 ? " border-b border-[var(--border)]" : ""}`}
					>
						<div className="flex items-center gap-3">
							<div className="w-[34px] h-[34px] rounded-[9px] bg-[var(--muted)] flex items-center justify-center text-base">
								{account.icon}
							</div>
							<div>
								<div className="font-display font-medium text-sm">
									{account.name}
								</div>
								<div className="text-xs text-[var(--solenne-text-muted)]">
									{account.detail}
								</div>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<StatusBadge status={account.status} />
							{account.status === "not_connected" && (
								<span className="text-[var(--solenne-text-faint)] text-lg">
									›
								</span>
							)}
						</div>
					</button>
				))}
			</div>
		</section>
	);
}
