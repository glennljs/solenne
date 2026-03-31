import { createFileRoute } from "@tanstack/react-router";
import { ProfileSection } from "../../../components/routes/settings/ProfileSection";
import { HouseholdSection } from "../../../components/routes/settings/HouseholdSection";
import { AccountSection } from "../../../components/routes/settings/AccountSection";
import { ConnectedAccountsSection } from "../../../components/routes/settings/ConnectedAccountsSection";

export const Route = createFileRoute("/_auth/_layout/settings")({
	component: SettingsPage,
});

function SettingsPage() {
	return (
		<div className="px-5 md:px-8 py-6 md:py-7 flex flex-col gap-6">
			<h1 className="font-display font-bold text-xl tracking-[-0.02em]">Settings</h1>

			<div className="flex flex-col gap-5">
				<ProfileSection />
				<HouseholdSection />
				<ConnectedAccountsSection />
				<AccountSection />
			</div>
		</div>
	);
}
