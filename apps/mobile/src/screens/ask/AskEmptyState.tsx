import type { Id } from "@convex/_generated/dataModel";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { api } from "@/convex/api";
import { mixColor, solenneColors } from "@/design/tokens";
import { AskCapabilities } from "./AskCapabilities";
import { AskSuggestions } from "./AskSuggestions";

type AskEmptyStateProps = {
	householdId: Id<"households">;
	disabled: boolean;
	onSubmitPrompt: (prompt: string) => void;
	// The hero composer, rendered between the greeting and the suggestions.
	composerSlot: ReactNode;
};

const timeOfDayGreeting = (): string => {
	const hour = new Date().getHours();
	if (hour < 12) return "Good morning";
	if (hour < 18) return "Good afternoon";
	return "Good evening";
};

const firstNameOf = (name: string | undefined | null): string | null => {
	if (!name) return null;
	const first = name.trim().split(/\s+/)[0];
	return first && first.length > 0 ? first : null;
};

// First-run hero for a fresh thread. The composer is the visual anchor; a
// time-aware greeting warms it, data-aware suggestion chips sit beneath it, and
// the capability disclosure + safety line teach the two-mode model.
export const AskEmptyState = ({
	householdId,
	disabled,
	onSubmitPrompt,
	composerSlot,
}: AskEmptyStateProps) => {
	const user = useQuery(api.users.getCurrentUser) as
		| { name?: string | null }
		| null
		| undefined;
	const firstName = firstNameOf(user?.name ?? undefined);

	return (
		<View className="w-full items-center gap-6">
			<View className="items-center gap-1.5">
				<View
					className="h-12 w-12 items-center justify-center rounded-2xl"
					style={{ backgroundColor: mixColor(solenneColors.sage, 0.12) }}
				>
					<MaterialIcons
						name="auto-awesome"
						size={22}
						color={solenneColors.sageDark}
					/>
				</View>
				<Text className="font-display text-[24px] text-espresso text-center mt-1">
					{timeOfDayGreeting()}
					{firstName ? `, ${firstName}` : ""}
				</Text>
				<Text className="font-body text-[14px] text-espresso-50">
					I'm Sol — what's on your plate?
				</Text>
			</View>

			<View className="w-full">{composerSlot}</View>

			<View className="w-full items-center gap-3">
				<AskSuggestions
					householdId={householdId}
					disabled={disabled}
					onPick={onSubmitPrompt}
					variant="hero"
				/>

				<AskCapabilities />

				<View className="flex-row items-center justify-center gap-1.5">
					<Feather name="lock" size={13} color={solenneColors.espresso50} />
					<Text className="font-body text-[12px] text-espresso-50 text-center">
						I'll always show you a change before it's saved.
					</Text>
				</View>
			</View>
		</View>
	);
};
