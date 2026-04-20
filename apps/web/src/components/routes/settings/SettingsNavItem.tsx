import { Button } from "@solenne/ui";
import { ChevronRight } from "lucide-react";
import {
	settingsActiveNavButtonClass,
	settingsInactiveNavButtonClass,
	settingsNavButtonClass,
} from "./settingsStyles";
import type { SettingsTab, SettingsTabOption } from "./settingsTypes";

type SettingsNavItemProps = {
	tab: SettingsTabOption;
	active: boolean;
	onSelect: (tab: SettingsTab) => void;
};

export const SettingsNavItem = ({
	tab,
	active,
	onSelect,
}: SettingsNavItemProps) => {
	const Icon = tab.icon;
	const stateClass = active
		? settingsActiveNavButtonClass
		: settingsInactiveNavButtonClass;

	return (
		<Button
			onClick={() => onSelect(tab.id)}
			className={`${settingsNavButtonClass} ${stateClass}`}
			size="md"
			variant="ghost"
		>
			<Icon className="h-5 w-5 shrink-0 self-center" />
			<span className="min-w-0 flex-1 truncate text-left">{tab.label}</span>
			<ChevronRight
				className={`ml-auto hidden h-3.5 w-3.5 shrink-0 self-center md:block ${
					active ? "text-sage" : "text-stone"
				}`}
			/>
		</Button>
	);
};
