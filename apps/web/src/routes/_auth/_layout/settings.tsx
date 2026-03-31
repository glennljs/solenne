import { createFileRoute } from "@tanstack/react-router";
import { Separator } from "@/components/ui/separator";
import { ProfileSection } from "../../../components/routes/settings/ProfileSection";
import { HouseholdSection } from "../../../components/routes/settings/HouseholdSection";
import { AccountSection } from "../../../components/routes/settings/AccountSection";

export const Route = createFileRoute("/_auth/_layout/settings")({
	component: SettingsPage,
});

function SettingsPage() {
	return (
		<div className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-10">
			<h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
			<ProfileSection />
			<Separator />
			<HouseholdSection />
			<Separator />
			<AccountSection />
		</div>
	);
}
