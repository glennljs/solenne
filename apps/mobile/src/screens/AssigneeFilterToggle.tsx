import type { Id } from "@convex/_generated/dataModel";
import clsx from "clsx";
import { Pressable, ScrollView, Text, View } from "react-native";

import type { AssigneeFilterValue } from "@/lib/assigneeFilter";

export type AssigneeFilterMember = {
	userId: Id<"users">;
	label: string;
};

type AssigneeFilterToggleProps = {
	value: AssigneeFilterValue;
	otherMembers: AssigneeFilterMember[];
	onChange: (value: AssigneeFilterValue) => void;
	accessibilityLabel?: string;
};

export const AssigneeFilterToggle = ({
	value,
	otherMembers,
	onChange,
	accessibilityLabel = "Filter by assignee",
}: AssigneeFilterToggleProps) => {
	const buttons: { value: AssigneeFilterValue; label: string }[] = [
		{ value: "mine", label: "Mine" },
		...otherMembers.map((member) => ({
			value: member.userId,
			label: member.label,
		})),
		{ value: "everyone", label: "Everyone" },
	];

	return (
		<ScrollView
			horizontal
			showsHorizontalScrollIndicator={false}
			accessibilityLabel={accessibilityLabel}
			className="-mx-1"
		>
			<View className="flex-row gap-2 px-1">
				{buttons.map((button) => {
					const selected = value === button.value;
					return (
						<Pressable
							key={button.value}
							accessibilityRole="button"
							accessibilityState={{ selected }}
							className={clsx(
								"rounded-full border px-3 py-[6px]",
								selected
									? "bg-sage border-sage"
									: "bg-oat-light border-oat-light",
							)}
							onPress={() => onChange(button.value)}
						>
							<Text
								className={clsx(
									"font-body-medium text-[13px] leading-[18px]",
									selected ? "text-surface" : "text-espresso-50",
								)}
							>
								{button.label}
							</Text>
						</Pressable>
					);
				})}
			</View>
		</ScrollView>
	);
};
