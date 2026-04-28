import { ChevronRight } from "lucide-react";
import { SETTINGS_TABS } from "./settingsData";
import type { SettingsTab } from "./settingsTypes";

type SettingsMobileIndexProps = {
	onSelect: (tab: SettingsTab) => void;
};

export const SettingsMobileIndex = ({ onSelect }: SettingsMobileIndexProps) => (
	<nav aria-label="Settings sections">
		<ul className="m-0 list-none divide-y divide-oat overflow-hidden rounded-xl border border-oat bg-surface p-0">
			{SETTINGS_TABS.map((tab) => {
				const Icon = tab.icon;
				return (
					<li key={tab.id}>
						<button
							type="button"
							onClick={() => onSelect(tab.id)}
							className="flex w-full items-center gap-3 px-4 py-4 text-left text-sm font-medium text-espresso transition-colors hover:bg-oat-light"
						>
							<Icon className="h-5 w-5 shrink-0 text-espresso-50" />
							<span className="min-w-0 flex-1">{tab.label}</span>
							<ChevronRight className="h-4 w-4 shrink-0 text-stone" />
						</button>
					</li>
				);
			})}
		</ul>
	</nav>
);
