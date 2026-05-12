import clsx from "clsx";
import { Pressable, Text, View } from "react-native";

import { Button, Textarea } from "@/design/primitives";

import { FLAG_CATEGORIES } from "./CreateTaskSheetSession";

type CreateTaskSheetFlagFormProps = {
	category: string | null;
	comment: string;
	isSaving: boolean;
	onCategoryChange: (category: string) => void;
	onCommentChange: (comment: string) => void;
	onCancel: () => void;
	onSubmit: () => void;
};

export const CreateTaskSheetFlagForm = ({
	category,
	comment,
	isSaving,
	onCategoryChange,
	onCommentChange,
	onCancel,
	onSubmit,
}: CreateTaskSheetFlagFormProps) => (
	<View className="gap-3 rounded-lg border border-oat bg-oat-light/40 px-3 py-3">
		<View className="gap-1">
			<Text className="text-espresso font-body-bold text-[14px] leading-[19px]">
				Flag as incorrect
			</Text>
			<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
				Tell us what looks off so future extractions improve.
			</Text>
		</View>

		<View className="flex-row flex-wrap gap-[6px]">
			{FLAG_CATEGORIES.map((flagCategory) => {
				const selected = category === flagCategory.value;
				return (
					<Pressable
						key={flagCategory.value}
						className={clsx(
							"rounded-full border px-3 py-[6px]",
							selected
								? "bg-[#fff1ed] border-[#d8aaa1]"
								: "bg-surface border-transparent",
						)}
						disabled={isSaving}
						onPress={() => onCategoryChange(flagCategory.value)}
					>
						<Text
							className={clsx(
								"font-body-medium text-[12px] leading-[16px]",
								selected ? "text-[#9b3d32]" : "text-espresso-50",
							)}
						>
							{flagCategory.label}
						</Text>
					</Pressable>
				);
			})}
		</View>

		<Textarea
			placeholder="Add context for the team"
			value={comment}
			onChangeText={onCommentChange}
		/>

		<View className="flex-row gap-2">
			<View className="flex-1">
				<Button
					isLoading={isSaving}
					size="sm"
					variant="danger"
					onPress={onSubmit}
				>
					Submit flag
				</Button>
			</View>
			<Button disabled={isSaving} size="sm" variant="ghost" onPress={onCancel}>
				Cancel
			</Button>
		</View>
	</View>
);
