import { createFileRoute } from "@tanstack/react-router";
import { GmailConnectionFeedbackBanner } from "../../../components/GmailConnectionFeedbackBanner";
import { ProfileSection } from "../../../components/routes/settings/ProfileSection";
import { HouseholdSection } from "../../../components/routes/settings/HouseholdSection";
import { AccountSection } from "../../../components/routes/settings/AccountSection";
import { ConnectedAccountsSection } from "../../../components/routes/settings/ConnectedAccountsSection";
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
	const { banner, dismissBanner } = useGmailConnectionBanner({
		gmail: search.gmail,
		reason: search.reason,
		to: "/settings",
	});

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
				<AccountSection />
			</div>
		</div>
	);
}
