import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { log } from "@/lib/logger";
import { dismissUndoToast, useUndoToastState } from "@/lib/undoToast";

const TAB_BAR_CLEARANCE = 64;

export const UndoToastHost = () => {
	const toast = useUndoToastState();
	const insets = useSafeAreaInsets();
	const [pendingId, setPendingId] = useState<number | null>(null);

	if (!toast) return null;

	const pending = pendingId === toast.id;

	const handleUndo = async () => {
		if (pending) return;
		setPendingId(toast.id);
		try {
			await toast.onUndo();
		} catch (error) {
			log.error("Undo action failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setPendingId(null);
			dismissUndoToast();
		}
	};

	return (
		<View
			pointerEvents="box-none"
			className="absolute inset-x-0 items-center"
			style={{ bottom: insets.bottom + TAB_BAR_CLEARANCE }}
		>
			<View className="bg-surface border-oat flex-row items-center gap-2 rounded-2xl border py-2 pl-4 pr-2 shadow-lg">
				<Text className="text-espresso font-body-medium text-[14px] leading-[20px]">
					{toast.message}
				</Text>
				<Pressable
					onPress={() => void handleUndo()}
					disabled={pending}
					hitSlop={8}
					className={`rounded-lg px-2 py-1 ${pending ? "opacity-50" : ""}`}
				>
					<Text className="text-sage-dark font-body-bold text-[14px] leading-[20px]">
						{pending ? "Undoing..." : "Undo"}
					</Text>
				</Pressable>
			</View>
		</View>
	);
};
