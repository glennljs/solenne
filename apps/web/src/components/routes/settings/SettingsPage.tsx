import { useState } from "react";
import { AccountSettingsSection } from "./AccountSettingsSection";
import { ConnectionsSettingsSection } from "./ConnectionsSettingsSection";
import { HouseholdSettingsSection } from "./HouseholdSettingsSection";
import { NotificationsSection } from "./NotificationsSection";
import { SettingsNav } from "./SettingsNav";
import type { SettingsTab } from "./settingsTypes";

const renderSettingsSection = (activeTab: SettingsTab) => {
	switch (activeTab) {
		case "account":
			return <AccountSettingsSection />;
		case "connected":
			return <ConnectionsSettingsSection />;
		case "household":
			return <HouseholdSettingsSection />;
		case "notifications":
			return <NotificationsSection />;
	}
};

export const SettingsPage = () => {
	const [activeTab, setActiveTab] = useState<SettingsTab>("account");

	return (
		<div className="flex flex-col gap-6 md:flex-row md:gap-10">
			<SettingsNav activeTab={activeTab} onTabChange={setActiveTab} />
			<main className="min-w-0 flex-1">{renderSettingsSection(activeTab)}</main>
		</div>
	);
};
