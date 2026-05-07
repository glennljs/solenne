import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import clsx from "clsx";

import { mixColor, solenneColors } from "@/design/tokens";
import { demoUser, type DemoItem } from "@/demo/demoData";

import { FIRST_NAME_BY_USER_ID, getTypeDotColor } from "./inboxUtils";
import { QuickActionButton, type QuickAction } from "./QuickActionButton";

type InboxItemRowProps = {
	item: DemoItem;
	meta: ReactNode;
	actions?: QuickAction[];
	hideAssignee?: boolean;
};

export const InboxItemRow = ({ item, meta, actions, hideAssignee = false }: InboxItemRowProps) => {
	const isMine = item.ownerUserId === demoUser._id;
	const ownerLabel = item.ownerUserId ? FIRST_NAME_BY_USER_ID[item.ownerUserId] : undefined;
	const showAssignee = !hideAssignee && (isMine || ownerLabel !== undefined);

	return (
		<View className="items-center flex-row gap-3 px-3 py-3">
			<View
				className="self-center rounded-full shrink-0 h-[10px] w-[10px]"
				style={{ backgroundColor: getTypeDotColor(item.type) }}
			/>
			<Pressable accessibilityRole="button" className="flex-1 shrink gap-1">
				<Text className="text-espresso shrink font-body-medium text-[14px] leading-[20px]" numberOfLines={1}>
					{item.title}
				</Text>
				<View className="items-center flex-row flex-wrap gap-2">{meta}</View>
			</Pressable>
			<View className="items-center flex-row shrink-0 gap-1">
				{showAssignee ? (
					<View
						className={clsx("rounded-full px-2 py-[2px]", !isMine && "bg-oat-light")}
						style={isMine ? { backgroundColor: mixColor(solenneColors.sage, 0.16) } : undefined}
					>
						<Text
							className={clsx(
								"font-body-medium text-[11px] leading-[14px]",
								isMine ? "text-sage-dark" : "text-espresso-50"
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
							/>
						))}
					</View>
				) : null}
			</View>
		</View>
	);
};
