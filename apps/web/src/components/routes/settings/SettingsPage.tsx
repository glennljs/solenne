import { AccountSettingsSection } from "./AccountSettingsSection";
import { ConnectionsSettingsSection } from "./ConnectionsSettingsSection";
import { HouseholdSettingsSection } from "./HouseholdSettingsSection";
import { NotificationSettingsSection } from "./NotificationSettingsSection";
import { SettingsNav } from "./SettingsNav";
import type { SettingsTab } from "./settingsTypes";

const renderSettingsSection = (activeTab: SettingsTab) => {
	switch (activeTab) {
		case "account":
			return <AccountSettingsSection />;
		case "notifications":
			return <NotificationSettingsSection />;
		case "connected":
			return <ConnectionsSettingsSection />;
		case "household":
			return <HouseholdSettingsSection />;
	}
};

type SettingsPageProps = {
	activeTab: SettingsTab;
	onTabChange: (tab: SettingsTab) => void;
};

export const SettingsPage = ({ activeTab, onTabChange }: SettingsPageProps) => {
	return (
		<div className="flex flex-col gap-6 md:flex-row md:gap-10">
			<SettingsNav activeTab={activeTab} onTabChange={onTabChange} />
			<main className="min-w-0 flex-1">{renderSettingsSection(activeTab)}</main>
		</div>
	);
};
