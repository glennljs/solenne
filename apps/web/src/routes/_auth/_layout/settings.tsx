import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { GmailConnectionFeedbackBanner } from "../../../components/GmailConnectionFeedbackBanner";
import { AccountSection } from "../../../components/routes/settings/AccountSection";
import { ConnectedAccountsSection } from "../../../components/routes/settings/ConnectedAccountsSection";
import { HouseholdSection } from "../../../components/routes/settings/HouseholdSection";
import { ProfileSection } from "../../../components/routes/settings/ProfileSection";
import { useGmailConnectionBanner } from "../../../lib/useGmailConnectionBanner";

export const Route = createFileRoute("/_auth/_layout/settings")({
	validateSearch: (search) => ({
		gmail:
			search.gmail === "connected" || search.gmail === "error"
				? (search.gmail as "connected" | "error")
				: undefined,
		reason: typeof search.reason === "string" ? search.reason : undefined,
	}),
	component: SettingsPage,
});

function SettingsPage() {
	const search = Route.useSearch();
	const [isDeletingAccount, setIsDeletingAccount] = useState(false);
	const { banner, dismissBanner } = useGmailConnectionBanner({
		gmail: search.gmail,
		reason: search.reason,
		to: "/settings",
	});

	if (isDeletingAccount) {
		return (
			<div className="px-5 md:px-8 py-6 md:py-7">
				<div className="rounded-[var(--radius)] border border-[var(--border)] bg-card px-5 py-6 shadow-[var(--solenne-card-shadow)]">
					<h1 className="font-display font-bold text-xl tracking-[-0.02em]">
						Deleting account
					</h1>
					<p className="mt-2 text-sm text-[var(--solenne-text-muted)]">
						Please wait while we remove your data and sign you out.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="px-5 md:px-8 py-6 md:py-7 flex flex-col gap-6">
			<h1 className="font-display font-bold text-xl tracking-[-0.02em]">
				Settings
			</h1>
			{banner && (
				<GmailConnectionFeedbackBanner
					title={banner.title}
					message={banner.message}
					tone={banner.tone}
					onDismiss={dismissBanner}
				/>
			)}

			<div className="flex flex-col gap-5">
				<ProfileSection />
				<HouseholdSection />
				<ConnectedAccountsSection />
				<AccountSection onDeletionStateChange={setIsDeletingAccount} />
			</div>
		</div>
	);
}
