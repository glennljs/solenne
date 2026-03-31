type OnboardingTabButtonProps = {
	active: boolean;
	label: string;
	onClick: () => void;
};

export const OnboardingTabButton = ({ active, label, onClick }: OnboardingTabButtonProps) => (
	<button
		type="button"
		onClick={onClick}
		className={`px-4 py-2 rounded-lg text-sm font-medium ${active ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
	>
		{label}
	</button>
);
