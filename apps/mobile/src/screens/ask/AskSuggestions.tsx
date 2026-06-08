import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import {
	type AskChipIntent,
	type AskSuggestedChip,
	DEFAULT_ASK_CHIPS,
} from "@solenne/planning";
import { useQuery } from "convex/react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { solenneColors } from "@/design/tokens";

type FeatherName = keyof typeof Feather.glyphMap;

// Intent → icon. Decorative; the chip's accessible name is its label text.
const INTENT_ICON: Record<AskChipIntent, FeatherName> = {
	overdue: "alert-triangle",
	dueSoon: "clock",
	unassigned: "user-plus",
	assignedToMe: "user",
	thisWeek: "calendar",
	addItem: "plus",
	reschedule: "calendar",
	ask: "help-circle",
};

type AskSuggestionsProps = {
	householdId: Id<"households">;
	disabled: boolean;
	onPick: (message: string) => void;
	// "hero" — the centered empty-state cluster. "inline" — a compact follow-up row.
	variant?: "hero" | "inline";
};

// Data-aware suggestion chips backed by assistant.suggestChips. Falls back to
// DEFAULT_ASK_CHIPS while the query loads so the row never flashes empty.
export const AskSuggestions = ({
	householdId,
	disabled,
	onPick,
	variant = "hero",
}: AskSuggestionsProps) => {
	const data = useQuery(api.assistant.suggestChips, { householdId }) as
		| { chips: AskSuggestedChip[] }
		| undefined;
	const source: readonly AskSuggestedChip[] = data?.chips?.length
		? data.chips
		: DEFAULT_ASK_CHIPS;
	const chips = variant === "inline" ? source.slice(0, 3) : source.slice(0, 5);
	if (chips.length === 0) return null;

	return (
		<View className={variant === "hero" ? "gap-3" : ""}>
			{variant === "hero" ? (
				<Text className="font-mono-medium text-[11px] tracking-[1.4px] uppercase text-espresso-50 text-center">
					Suggestions
				</Text>
			) : null}
			<View
				className={`flex-row flex-wrap gap-2 ${
					variant === "hero" ? "justify-center" : "justify-start"
				}`}
			>
				{chips.map((chip) => (
					<Pressable
						key={chip.id}
						accessibilityRole="button"
						accessibilityLabel={chip.label}
						disabled={disabled}
						onPress={() => onPick(chip.label)}
						className={`flex-row items-center gap-1.5 rounded-full border border-oat bg-surface px-3 py-2 ${
							disabled ? "opacity-50" : ""
						}`}
					>
						<Feather
							name={INTENT_ICON[chip.intent] ?? "help-circle"}
							size={13}
							color={
								chip.tone === "write"
									? solenneColors.sageDark
									: solenneColors.espresso50
							}
						/>
						<Text className="font-body text-[14px] text-espresso">
							{chip.label}
						</Text>
					</Pressable>
				))}
			</View>
		</View>
	);
};
