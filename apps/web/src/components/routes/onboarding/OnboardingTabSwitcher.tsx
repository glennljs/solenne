import { OnboardingTabButton } from "./OnboardingTabButton";

type OnboardingTabSwitcherProps = {
	activeTab: "create" | "join";
	onSwitch: (tab: "create" | "join") => void;
};

export const OnboardingTabSwitcher = ({ activeTab, onSwitch }: OnboardingTabSwitcherProps) => (
	<div className="flex gap-2 mb-6">
		<OnboardingTabButton label="Create" active={activeTab === "create"} onClick={() => onSwitch("create")} />
		<OnboardingTabButton
			label="Join with invite"
			active={activeTab === "join"}
			onClick={() => onSwitch("join")}
		/>
	</div>
);
