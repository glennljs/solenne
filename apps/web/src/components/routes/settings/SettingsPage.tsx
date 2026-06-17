import { ChevronLeft } from "lucide-react";
import { AccountSettingsSection } from "./AccountSettingsSection";
import { BillingSettingsSection } from "./BillingSettingsSection";
import { ConnectionsSettingsSection } from "./ConnectionsSettingsSection";
import { HelpSettingsSection } from "./HelpSettingsSection";
import { HouseholdSettingsSection } from "./HouseholdSettingsSection";
import { NotificationSettingsSection } from "./NotificationSettingsSection";
import { SettingsMobileIndex } from "./SettingsMobileIndex";
import { SettingsNav } from "./SettingsNav";
import type { SettingsTab } from "./settingsTypes";

const renderSettingsSection = (activeTab: SettingsTab) => {
	switch (activeTab) {
		case "account":
			return <AccountSettingsSection />;
		case "billing":
			return <BillingSettingsSection />;
		case "notifications":
			return <NotificationSettingsSection />;
		case "connected":
			return <ConnectionsSettingsSection />;
		case "household":
			return <HouseholdSettingsSection />;
		case "help":
			return <HelpSettingsSection />;
	}
};

type SettingsPageProps = {
	activeTab: SettingsTab | undefined;
	onTabChange: (tab: SettingsTab | undefined) => void;
};

export const SettingsPage = ({ activeTab, onTabChange }: SettingsPageProps) => {
	const desktopTab: SettingsTab = activeTab ?? "account";

	return (
		<div className="flex flex-col gap-4 md:flex-row md:gap-10">
			{!activeTab ? (
				<div className="md:hidden">
					<SettingsMobileIndex onSelect={(tab) => onTabChange(tab)} />
				</div>
			) : null}

			<div className="hidden md:block">
				<SettingsNav activeTab={desktopTab} onTabChange={onTabChange} />
			</div>

			<main
				className={`min-w-0 flex-1 ${activeTab ? "block" : "hidden md:block"}`}
			>
				{activeTab ? (
					<button
						type="button"
						onClick={() => onTabChange(undefined)}
						className="-ml-1 mb-4 inline-flex items-center gap-1 text-sm font-medium text-espresso-50 transition-colors hover:text-espresso md:hidden"
					>
						<ChevronLeft className="h-4 w-4" />
						Settings
					</button>
				) : null}
				{renderSettingsSection(desktopTab)}
			</main>
		</div>
	);
};
