import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { solenneColors } from "@/design/tokens";

type AskComposerProps = {
	sending: boolean;
	notice: string | null;
	onSubmit: (text: string) => void;
	// "bar" — pinned to the bottom of an active transcript. "hero" — the larger
	// input that anchors the empty state.
	variant?: "bar" | "hero";
};

// Message input for the Ask thread. Send button submits (no Enter-to-send on
// mobile). Text-only by design — manual/structured task creation lives in the
// header, so the leading slot isn't mistaken for an attach (paperclip) control.
export const AskComposer = ({
	sending,
	notice,
	onSubmit,
	variant = "bar",
}: AskComposerProps) => {
	const [text, setText] = useState("");
	const trimmed = text.trim();
	const canSend = trimmed.length > 0 && !sending;

	const submit = () => {
		if (!canSend) return;
		onSubmit(trimmed);
		setText("");
	};

	return (
		<View>
			{notice ? (
				<Text className="font-body text-[13px] leading-[18px] text-[#a14545] mb-2">
					{notice}
				</Text>
			) : null}
			<View className="flex-row items-end gap-2 rounded-2xl border border-oat bg-surface px-2 py-1.5">
				<TextInput
					accessibilityLabel="Message Solenne"
					multiline
					value={text}
					onChangeText={setText}
					placeholder={
						variant === "hero"
							? "Ask or tell Solenne anything…"
							: "Ask or tell Solenne…"
					}
					placeholderTextColor={solenneColors.stone}
					className="flex-1 font-body text-[16px] leading-[20px] text-espresso px-1 py-2"
					style={{ maxHeight: 132, minHeight: 36 }}
				/>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Send"
					disabled={!canSend}
					onPress={submit}
					className={`h-9 w-9 items-center justify-center rounded-full ${
						canSend ? "bg-sage" : "bg-oat-light"
					}`}
				>
					<Feather
						name="arrow-up"
						size={18}
						color={canSend ? solenneColors.surface : solenneColors.espresso50}
					/>
				</Pressable>
			</View>
		</View>
	);
};
