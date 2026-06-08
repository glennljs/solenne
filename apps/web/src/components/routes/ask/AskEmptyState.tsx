import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Lock, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { AskCapabilities } from "./AskCapabilities";
import { AskSuggestions } from "./AskSuggestions";

interface AskEmptyStateProps {
	householdId: Id<"households">;
	disabled: boolean;
	onSubmitPrompt: (prompt: string) => void;
	// The hero composer, rendered between the greeting and the suggestions.
	composerSlot: ReactNode;
}

const timeOfDayGreeting = (): string => {
	const hour = new Date().getHours();
	if (hour < 12) return "Good morning";
	if (hour < 18) return "Good afternoon";
	return "Good evening";
};

const firstNameOf = (name: string | undefined): string | null => {
	if (!name) return null;
	const first = name.trim().split(/\s+/)[0];
	return first && first.length > 0 ? first : null;
};

// First-run hero for a fresh thread (PRD §9.4). The composer is the visual
// anchor; a time-aware greeting warms it, data-aware suggestion chips sit beneath
// it, and the capability disclosure + safety line teach the two-mode model.
export const AskEmptyState = ({
	householdId,
	disabled,
	onSubmitPrompt,
	composerSlot,
}: AskEmptyStateProps) => {
	const user = useQuery(api.users.getCurrentUser);
	const firstName = firstNameOf(user?.name ?? undefined);

	return (
		<div className="mx-auto flex w-full max-w-xl flex-col items-center gap-6 text-center">
			<div className="space-y-1.5">
				<div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-sage/10 text-sage-dark">
					<Sparkles className="h-5 w-5" />
				</div>
				<h2 className="m-0 font-display text-2xl font-medium text-espresso">
					{timeOfDayGreeting()}
					{firstName ? `, ${firstName}` : ""}
				</h2>
				<p className="m-0 text-sm text-espresso-50">
					I'm Sol — what's on your plate?
				</p>
			</div>

			<div className="w-full">{composerSlot}</div>

			{/* Suggestions, capability disclosure, and the safety line read as one
			    tight footer cluster beneath the composer. */}
			<div className="flex w-full flex-col items-center gap-3">
				<AskSuggestions
					householdId={householdId}
					disabled={disabled}
					onPick={onSubmitPrompt}
					variant="hero"
				/>

				<AskCapabilities />

				<p className="m-0 flex items-center justify-center gap-1.5 text-xs text-espresso-50">
					<Lock className="h-3.5 w-3.5" />
					I'll always show you a change before it's saved.
				</p>
			</div>
		</div>
	);
};
