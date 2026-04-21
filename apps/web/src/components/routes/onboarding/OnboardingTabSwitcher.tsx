type OnboardingTabSwitcherProps = {
	activeTab: "create" | "join";
	onSwitch: (tab: "create" | "join") => void;
};

export const OnboardingTabSwitcher = ({
	activeTab,
	onSwitch,
}: OnboardingTabSwitcherProps) => (
	<fieldset className="-mx-2 mb-7 flex gap-1 border-b border-[var(--ui-color-oat)] px-2">
		<legend className="sr-only">Choose onboarding flow</legend>
		<TabLabel
			label="Create"
			value="create"
			active={activeTab === "create"}
			onSelect={() => onSwitch("create")}
		/>
		<TabLabel
			label="Join with invite"
			value="join"
			active={activeTab === "join"}
			onSelect={() => onSwitch("join")}
		/>
	</fieldset>
);

type TabLabelProps = {
	label: string;
	value: "create" | "join";
	active: boolean;
	onSelect: () => void;
};

const TabLabel = ({ label, value, active, onSelect }: TabLabelProps) => (
	<label
		className={`relative cursor-pointer select-none px-3 pb-3 pt-1 text-sm font-semibold tracking-wide transition-colors ${
			active
				? "text-[var(--ui-color-espresso)]"
				: "text-[var(--ui-color-espresso-50)] hover:text-[var(--ui-color-espresso-75)]"
		}`}
	>
		<input
			type="radio"
			name="onboarding-flow"
			value={value}
			checked={active}
			onChange={onSelect}
			className="sr-only"
		/>
		<span>{label}</span>
		<span
			aria-hidden
			className={`absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-[var(--ui-color-sage)] transition-opacity ${
				active ? "opacity-100" : "opacity-0"
			}`}
		/>
	</label>
);
