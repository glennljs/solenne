import { MaterialIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { Button, Input } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import type { QuickCreateParseResult } from "./CreateTaskSheetSession";

type CreateTaskSheetQuickCaptureProps = {
	text: string;
	onChangeText: (text: string) => void;
	onParse: () => void;
	isParsing: boolean;
	disabled: boolean;
	parseResult: QuickCreateParseResult | null;
};

// Natural-language capture box at the top of the manual create sheet (create mode
// only). Mirrors web's QuickCreateCreateBody "Describe it" section: free text →
// quickcreate.parse → drafts. The owning editor drops 1 draft into the form or
// shows a list for 2+. Cap / error / clarification states surface inline; the
// manual form below stays usable regardless.
export const CreateTaskSheetQuickCapture = ({
	text,
	onChangeText,
	onParse,
	isParsing,
	disabled,
	parseResult,
}: CreateTaskSheetQuickCaptureProps) => {
	const remaining =
		parseResult?.status === "capped" ? parseResult.meter.remainingUnits : null;

	return (
		<View className="gap-2">
			<View className="flex-row items-center gap-1.5">
				<MaterialIcons
					name="auto-awesome"
					size={13}
					color={solenneColors.sage}
				/>
				<Text className="text-sage-dark font-mono-medium text-[10px] tracking-[1.4px] uppercase">
					Describe it
				</Text>
			</View>

			<Input
				bottomSheet
				multiline
				numberOfLines={3}
				placeholder={'Describe it — "pay school fees Friday"'}
				value={text}
				style={{ minHeight: 80, textAlignVertical: "top" }}
				onChangeText={onChangeText}
			/>

			<View className="flex-row">
				<Button
					size="sm"
					isLoading={isParsing}
					disabled={disabled || text.trim().length === 0}
					leadingIcon={
						<MaterialIcons
							name="auto-awesome"
							size={14}
							color={solenneColors.surface}
						/>
					}
					onPress={onParse}
				>
					{isParsing ? "Reading…" : "Create from text"}
				</Button>
			</View>

			{parseResult?.status === "capped" ? (
				<Text className="text-espresso-75 font-body text-[13px] leading-[18px]">
					You've used your AI quota for now
					{remaining === null || remaining === "unlimited"
						? ""
						: ` (${remaining} left)`}
					. You can still add an item by hand below.
				</Text>
			) : null}

			{parseResult?.status === "error" ? (
				<Text className="text-[#a14545] font-body text-[13px] leading-[18px]">
					Couldn't read that. Try again, or fill in the form below.
				</Text>
			) : null}

			{parseResult?.status === "ok" && parseResult.needsClarification ? (
				<Text className="text-espresso-75 font-body text-[13px] leading-[18px]">
					{parseResult.needsClarification}
				</Text>
			) : null}
		</View>
	);
};
