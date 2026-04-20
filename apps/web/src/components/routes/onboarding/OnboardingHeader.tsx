import { Badge } from "@solenne/ui";

export const OnboardingHeader = () => (
	<div className="mb-6">
		<Badge tone="success">Household setup</Badge>
		<h1 className="mb-2 mt-4 font-[var(--ui-font-display)] text-4xl leading-tight text-[var(--ui-color-espresso)]">
			Set up your household
		</h1>
		<p className="text-sm leading-6 text-[var(--ui-color-espresso-50)]">
			Create a new household or join one with an invite.
		</p>
	</div>
);
