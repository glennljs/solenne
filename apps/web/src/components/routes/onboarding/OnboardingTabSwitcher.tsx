type OnboardingTabSwitcherProps = {
	activeTab: "create" | "join";
	onSwitch: (tab: "create" | "join") => void;
};

export const OnboardingTabSwitcher = ({
	activeTab,
	onSwitch,
}: OnboardingTabSwitcherProps) => (
	<fieldset className="mb-6 inline-flex rounded-full border border-[var(--ui-color-oat)] bg-white p-1">
		<legend className="sr-only">Choose onboarding flow</legend>
		<label
			className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
				activeTab === "create"
					? "bg-[var(--ui-color-sage)] text-white"
					: "text-[var(--ui-color-espresso-50)]"
			}`}
		>
			<input
				type="radio"
				name="onboarding-flow"
				value="create"
				checked={activeTab === "create"}
				onChange={() => onSwitch("create")}
				className="sr-only"
			/>
			<span>Create</span>
		</label>
		<label
			className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
				activeTab === "join"
					? "bg-[var(--ui-color-sage)] text-white"
					: "text-[var(--ui-color-espresso-50)]"
			}`}
		>
			<input
				type="radio"
				name="onboarding-flow"
				value="join"
				checked={activeTab === "join"}
				onChange={() => onSwitch("join")}
				className="sr-only"
			/>
			<span>Join with invite</span>
		</label>
	</fieldset>
);
