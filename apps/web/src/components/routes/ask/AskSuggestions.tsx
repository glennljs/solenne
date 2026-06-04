import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
	AlertTriangle,
	CalendarClock,
	CalendarDays,
	Clock,
	MessageCircleQuestion,
	Plus,
	User,
	UserPlus,
} from "lucide-react";
import type { ComponentType } from "react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import {
	type AskChipIntent,
	type AskSuggestedChip,
	DEFAULT_ASK_CHIPS,
} from "./askShared";

// Intent → icon. Decorative (aria-hidden); the chip's accessible name is its
// label text. Keeping the map here avoids pulling lucide into shared .ts.
const INTENT_ICON: Record<
	AskChipIntent,
	ComponentType<{ className?: string }>
> = {
	overdue: AlertTriangle,
	dueSoon: Clock,
	unassigned: UserPlus,
	assignedToMe: User,
	thisWeek: CalendarDays,
	addItem: Plus,
	reschedule: CalendarClock,
	ask: MessageCircleQuestion,
};

interface AskSuggestionsProps {
	householdId: Id<"households">;
	disabled: boolean;
	onPick: (prompt: string) => void;
	// "hero" — the centered empty-state cluster. "inline" — a compact follow-up
	// row under the latest answer.
	variant?: "hero" | "inline";
}

// Data-aware suggestion chips backed by assistant.suggestChips. Falls back to
// DEFAULT_ASK_CHIPS while the query loads so the row never flashes empty.
export const AskSuggestions = ({
	householdId,
	disabled,
	onPick,
	variant = "hero",
}: AskSuggestionsProps) => {
	const data = useQuery(api.assistant.suggestChips, { householdId });
	const source: readonly AskSuggestedChip[] = data?.chips?.length
		? data.chips
		: DEFAULT_ASK_CHIPS;
	const chips = variant === "inline" ? source.slice(0, 3) : source.slice(0, 5);
	if (chips.length === 0) return null;

	return (
		<div className={variant === "hero" ? "flex flex-col gap-3" : ""}>
			{variant === "hero" ? (
				<p className="m-0 text-xs font-bold uppercase tracking-wide text-espresso-50">
					Suggestions
				</p>
			) : null}
			<div
				className={`flex flex-wrap gap-2 ${
					variant === "hero" ? "justify-center" : "justify-start"
				}`}
			>
				{chips.map((chip) => {
					const Icon = INTENT_ICON[chip.intent] ?? MessageCircleQuestion;
					return (
						<button
							key={chip.id}
							type="button"
							disabled={disabled}
							onClick={() => onPick(chip.prompt)}
							className="inline-flex items-center gap-1.5 rounded-full border border-oat bg-surface px-3 py-1.5 text-sm text-espresso transition-colors hover:border-sage hover:bg-sage/5 disabled:cursor-not-allowed disabled:opacity-50"
						>
							<Icon
								className={`h-3.5 w-3.5 ${
									chip.tone === "write" ? "text-sage-dark" : "text-espresso-50"
								}`}
							/>
							{chip.label}
						</button>
					);
				})}
			</div>
		</div>
	);
};
