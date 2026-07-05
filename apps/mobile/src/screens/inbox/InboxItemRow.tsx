import clsx from "clsx";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import { useKidTags } from "@/lib/kidTags";
import { KidTagChip } from "@/screens/KidTagChip";

import { getTypeDotColor, type InboxItem } from "./inboxUtils";
import { type QuickAction, QuickActionButton } from "./QuickActionButton";

type InboxItemRowProps = {
	item: InboxItem;
	meta: ReactNode;
	actions?: QuickAction[];
	hideAssignee?: boolean;
	assigneeLabel?: string | null;
	isMine?: boolean;
	onOpen?: (itemId: InboxItem["_id"]) => void;
};

export const InboxItemRow = ({
	item,
	meta,
	actions,
	hideAssignee = false,
	assigneeLabel,
	isMine = false,
	onOpen,
}: InboxItemRowProps) => {
	const { kidById } = useKidTags();
	const kid = item.kidId ? kidById.get(item.kidId) : undefined;
	const ownerLabel = assigneeLabel ?? undefined;
	const showAssignee = !hideAssignee && (isMine || ownerLabel !== undefined);

	return (
		<View className="items-center flex-row gap-3 px-3 py-3">
			<View
				className="self-center rounded-full shrink-0 h-[10px] w-[10px]"
				style={{ backgroundColor: getTypeDotColor(item.type) }}
			/>
			<Pressable
				accessibilityRole="button"
				className="flex-1 shrink gap-1"
				onPress={() => onOpen?.(item._id)}
			>
				<Text
					className="text-espresso shrink font-body-medium text-[14px] leading-[20px]"
					numberOfLines={1}
				>
					{item.title}
				</Text>
				<View className="items-center flex-row flex-wrap gap-2">
					{kid ? <KidTagChip kid={kid} /> : null}
					{meta}
				</View>
			</Pressable>
			<View className="items-center flex-row shrink-0 gap-1">
				{showAssignee ? (
					<View
						className={clsx(
							"rounded-full px-2 py-[2px]",
							!isMine && "bg-oat-light",
						)}
						style={
							isMine
								? { backgroundColor: mixColor(solenneColors.sage, 0.16) }
								: undefined
						}
					>
						<Text
							className={clsx(
								"font-body-medium text-[11px] leading-[14px]",
								isMine ? "text-sage-dark" : "text-espresso-50",
							)}
						>
							{isMine ? "You" : ownerLabel}
						</Text>
					</View>
				) : null}
				{actions && actions.length > 0 ? (
					<View className="flex-row">
						{actions.map((action) => (
							<QuickActionButton
								key={action.key}
								icon={action.icon}
								label={action.label}
								tone={action.tone}
								disabled={action.disabled}
								onPress={action.onPress}
							/>
						))}
					</View>
				) : null}
			</View>
		</View>
	);
};
