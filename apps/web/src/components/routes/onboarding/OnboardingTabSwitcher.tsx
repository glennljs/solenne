import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type OnboardingTabSwitcherProps = {
	activeTab: "create" | "join";
	onSwitch: (tab: "create" | "join") => void;
};

export const OnboardingTabSwitcher = ({
	activeTab,
	onSwitch,
}: OnboardingTabSwitcherProps) => (
	<ToggleGroup
		type="single"
		value={activeTab}
		onValueChange={(value) => {
			if (value === "create" || value === "join") onSwitch(value);
		}}
		className="mb-6 justify-start"
	>
		<ToggleGroupItem value="create">Create</ToggleGroupItem>
		<ToggleGroupItem value="join">Join with invite</ToggleGroupItem>
	</ToggleGroup>
);
