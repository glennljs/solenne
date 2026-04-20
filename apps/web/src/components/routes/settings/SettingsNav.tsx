import { SettingsNavItem } from "./SettingsNavItem";
import { SETTINGS_TABS } from "./settingsData";
import type { SettingsTab } from "./settingsTypes";

type SettingsNavProps = {
	activeTab: SettingsTab;
	onTabChange: (tab: SettingsTab) => void;
};

export const SettingsNav = ({ activeTab, onTabChange }: SettingsNavProps) => (
	<nav aria-label="Settings sections" className="shrink-0 md:w-52">
		<ul className="m-0 flex list-none gap-1 overflow-x-auto p-0 pb-2 md:flex-col md:overflow-x-visible md:pb-0">
			{SETTINGS_TABS.map((tab) => (
				<li key={tab.id}>
					<SettingsNavItem
						tab={tab}
						active={tab.id === activeTab}
						onSelect={onTabChange}
					/>
				</li>
			))}
		</ul>
	</nav>
);
