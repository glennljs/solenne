import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { Pressable, Text, View } from "react-native";

import { mixColor, solenneColors } from "@/design/tokens";
import type { FilterState } from "./AdvancedForwardingTypes";

type AdvancedForwardingFiltersStepProps = {
	filterState: FilterState;
	filterExpanded: boolean;
	forwardingAddress: string;
	isVerified: boolean;
	onFilterExpandedChange: (expanded: boolean) => void;
	onFilterStateChange: (state: FilterState) => void;
};

const FILTER_EXAMPLES = [
	{
		from: "from:@lincolnelementary.edu",
		desc: "All emails from Lincoln Elementary",
	},
	{ from: "from:coach.williams@gmail.com", desc: "Emails from Coach Williams" },
	{
		from: 'subject:(newsletter OR "school update")',
		desc: 'Emails with "newsletter" or "school update" in subject',
	},
];

const stepDoneBorder = mixColor(solenneColors.sage, 0.4);

export const AdvancedForwardingFiltersStep = ({
	filterState,
	filterExpanded,
	forwardingAddress,
	isVerified,
	onFilterExpandedChange,
	onFilterStateChange,
}: AdvancedForwardingFiltersStepProps) => (
	<View
		className="rounded-xl border p-4 mb-6"
		style={{
			backgroundColor: solenneColors.surface,
			borderColor: filterState === "done" ? stepDoneBorder : solenneColors.oat,
			opacity: !isVerified && filterState !== "done" ? 0.5 : 1,
		}}
		pointerEvents={!isVerified && filterState !== "done" ? "none" : undefined}
	>
		<View className="flex-row items-center gap-2.5 mb-2">
			<View
				className="h-6 w-6 rounded-full items-center justify-center"
				style={{
					backgroundColor:
						filterState === "done"
							? solenneColors.sage
							: isVerified
								? solenneColors.sageLight
								: solenneColors.oatLight,
				}}
			>
				{filterState === "done" ? (
					<Ionicons
						name="checkmark"
						size={14}
						color={solenneColors.surface}
					/>
				) : (
					<Text
						className="font-body-medium text-[11px]"
						style={{
							color: isVerified ? solenneColors.sageDark : solenneColors.espresso50,
						}}
					>
						2
					</Text>
				)}
			</View>
			<Text className="font-display text-[15px] text-espresso flex-1">
				Create Gmail filters
			</Text>
		</View>

		<Text className="font-body text-[13px] text-espresso-50 mb-4">
			Set up filters so matching emails automatically forward to Solenne.
		</Text>

		{filterState !== "done" && (
			<>
				<Pressable
					accessibilityRole="button"
					onPress={() => onFilterExpandedChange(!filterExpanded)}
					className="flex-row items-center gap-2 mb-3"
				>
					<Ionicons
						name={filterExpanded ? "chevron-up" : "chevron-down"}
						size={16}
						color={solenneColors.sage}
					/>
					<Text
						className="font-body text-[13px]"
						style={{ color: solenneColors.sage }}
					>
						{filterExpanded ? "Hide" : "Show"} filter examples
					</Text>
				</Pressable>

				{filterExpanded && (
					<View
						className="rounded-lg p-4 mb-4 gap-3"
						style={{ backgroundColor: solenneColors.oatLight }}
					>
						<Text className="font-mono-medium text-[11px] uppercase text-espresso mb-1">
							Example filters:
						</Text>
						{FILTER_EXAMPLES.map((filter) => (
							<View
								key={filter.from}
								className="rounded-lg border px-3 py-2"
								style={{
									borderColor: solenneColors.oat,
									backgroundColor: solenneColors.surface,
								}}
							>
								<Text className="font-mono text-[11px] text-espresso">
									{filter.from}
								</Text>
								<Text className="font-body text-[11px] text-espresso-50 mt-0.5">
									{filter.desc}
								</Text>
							</View>
						))}
						<Text className="font-body text-[11px] text-espresso-50 mt-1">
							In Gmail, search for the filter criteria, then: Click the filter
							icon → Create filter → Check Forward it to {forwardingAddress}
						</Text>
					</View>
				)}

				<View className="flex-row gap-2">
					<Pressable
						accessibilityRole="button"
						onPress={() => onFilterStateChange("done")}
						className="flex-row items-center gap-2 rounded-lg px-4 py-2.5"
						style={{ backgroundColor: solenneColors.sage }}
					>
						<Text className="font-body-medium text-[13px] text-white">
							I've set up my filters
						</Text>
						<Ionicons
							name="checkmark"
							size={16}
							color={solenneColors.surface}
						/>
					</Pressable>
					<Pressable
						accessibilityRole="link"
						onPress={() =>
							void Linking.openURL(
								"https://mail.google.com/mail/u/0/#settings/filters",
							)
						}
						className="flex-row items-center gap-1.5 rounded-lg border px-3 py-2.5"
						style={{ borderColor: solenneColors.oat }}
					>
						<Ionicons
							name="open-outline"
							size={12}
							color={solenneColors.sage}
						/>
						<Text
							className="font-body text-[12px]"
							style={{ color: solenneColors.sage }}
						>
							Open Gmail filters
						</Text>
					</Pressable>
				</View>
			</>
		)}

		{filterState === "done" && (
			<View className="flex-row items-center gap-2">
				<Ionicons
					name="checkmark-circle-outline"
					size={16}
					color={solenneColors.sage}
				/>
				<Text
					className="font-body-medium text-[13px]"
					style={{ color: solenneColors.sage }}
				>
					Filters configured — matching emails will forward automatically.
				</Text>
			</View>
		)}
	</View>
);
