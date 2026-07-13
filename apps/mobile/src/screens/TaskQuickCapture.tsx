import { MaterialIcons } from "@expo/vector-icons";
import { getBillingPrompt } from "@solenne/constants";
import { Text, View } from "react-native";

import { Button, Input } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import type { QuickCreateParseResult } from "./TaskSession";

type TaskQuickCaptureProps = {
	text: string;
	onChangeText: (text: string) => void;
	onParse: () => void;
	isParsing: boolean;
	disabled: boolean;
	parseResult: QuickCreateParseResult | null;
};

// Natural-language capture box at the top of the manual create screen (create mode
// only). Mirrors web's QuickCreateCreateBody "Describe it" section: free text →
// quickcreate.parse → drafts. The owning editor drops 1 draft into the form or
// shows a list for 2+. Cap / error / clarification states surface inline; the
// manual form below stays usable regardless.
export const TaskQuickCapture = ({
	text,
	onChangeText,
	onParse,
	isParsing,
	disabled,
	parseResult,
}: TaskQuickCaptureProps) => {
	const remaining =
		parseResult?.status === "capped" ? parseResult.meter.remainingUnits : null;
	const billingPrompt =
		parseResult?.status === "capped" && parseResult.reason !== "usage_limit"
			? getBillingPrompt(parseResult.reason, true)
			: null;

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
					{billingPrompt
						? `${billingPrompt.title}. ${billingPrompt.message}`
						: `You've used your AI quota for now${
								remaining === null || remaining === "unlimited"
									? ""
									: ` (${remaining} left)`
							}.`}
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
