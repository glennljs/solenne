import type { Id } from "@convex/_generated/dataModel";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import type { ComponentProps } from "react";
import { Text, View } from "react-native";
import { api } from "@/convex/api";
import { solenneColors } from "@/design/tokens";

type EmailUsageCardProps = {
	householdId: Id<"households">;
};

type FeatherIconName = ComponentProps<typeof Feather>["name"];

const formatPeriodLabel = (period: string): string => {
	const [yearStr, monthStr] = period.split("-");
	const year = Number(yearStr);
	const month = Number(monthStr);
	if (!Number.isFinite(year) || !Number.isFinite(month)) return period;
	const date = new Date(Date.UTC(year, month - 1, 1));
	return date.toLocaleDateString(undefined, {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
};

const formatResetLabel = (period: string): string | undefined => {
	const [yearStr, monthStr] = period.split("-");
	const year = Number(yearStr);
	const month = Number(monthStr);
	if (!Number.isFinite(year) || !Number.isFinite(month)) return undefined;
	const next = new Date(Date.UTC(year, month, 1));
	return next.toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});
};

const formatCount = (value: number): string => value.toLocaleString();

type UsageMeterProps = {
	label: string;
	unitLabel: string;
	icon: FeatherIconName;
	completedCount: number;
	reservedCount: number;
	cap: "unlimited" | number;
};

const UsageMeter = ({
	label,
	unitLabel,
	icon,
	completedCount,
	reservedCount,
	cap,
}: UsageMeterProps) => {
	const isUnlimited = cap === "unlimited";
	const numericCap = isUnlimited ? undefined : cap;
	const used = completedCount + reservedCount;
	const percent =
		numericCap && numericCap > 0
			? Math.min(100, Math.round((used / numericCap) * 100))
			: 0;
	const remaining =
		typeof numericCap === "number" ? Math.max(0, numericCap - used) : undefined;
	const nearCap = !isUnlimited && percent >= 80;

	return (
		<View className="gap-3">
			<View className="flex-row items-center justify-between">
				<View className="flex-row items-center gap-2">
					<View className="h-7 w-7 items-center justify-center rounded-full bg-oat-light">
						<Feather name={icon} size={13} color={solenneColors.espresso75} />
					</View>
					<Text className="text-espresso font-body-medium text-[14px] leading-[20px]">
						{label}
					</Text>
				</View>
				{isUnlimited ? (
					<View className="rounded-full bg-sage-light px-2 py-0.5">
						<Text className="text-sage-dark font-body-medium text-[10px] uppercase tracking-[1px]">
							Unlimited
						</Text>
					</View>
				) : null}
			</View>

			<View className="flex-row items-baseline gap-1.5">
				<Text className="text-espresso font-display text-[28px] leading-[30px]">
					{formatCount(completedCount)}
				</Text>
				<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
					{isUnlimited
						? `${unitLabel} processed`
						: `of ${formatCount(numericCap as number)} ${unitLabel}`}
				</Text>
			</View>

			{!isUnlimited ? (
				<View>
					<View className="h-1.5 w-full rounded-full bg-oat-light overflow-hidden">
						<View
							className={`h-full rounded-full ${
								nearCap ? "bg-espresso" : "bg-sage"
							}`}
							style={{ width: `${percent}%` }}
						/>
					</View>
					<View className="flex-row items-center justify-between mt-2">
						<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
							{percent}% used
						</Text>
						{remaining !== undefined ? (
							<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
								{formatCount(remaining)} left
							</Text>
						) : null}
					</View>
				</View>
			) : null}

			{reservedCount > 0 ? (
				<View className="flex-row items-center gap-2">
					<View className="h-1.5 w-1.5 rounded-full bg-sage" />
					<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
						{formatCount(reservedCount)} in progress
					</Text>
				</View>
			) : null}
		</View>
	);
};

export const EmailUsageCard = ({ householdId }: EmailUsageCardProps) => {
	const usage = useQuery(api.email_usage.getHouseholdEmailUsage, {
		householdId,
	});
	const imageUsage = useQuery(api.image_usage.getHouseholdImageUsage, {
		householdId,
	});
	const aiUsage = useQuery(api.ai_usage.getHouseholdAiUsage, {
		householdId,
	});

	if (!usage || !imageUsage || !aiUsage) return null;

	const periodLabel = formatPeriodLabel(usage.period);
	const resetLabel = formatResetLabel(usage.period);

	return (
		<View className="gap-2">
			<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[1.1px] px-3">
				USAGE
			</Text>
			<View className="bg-surface border-oat border rounded-xl overflow-hidden">
				<View className="flex-row items-center justify-between px-5 py-3 border-b border-oat bg-oat-light/40">
					<Text className="text-espresso font-body-medium text-[13px] leading-[18px]">
						{periodLabel}
					</Text>
					{resetLabel ? (
						<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
							Resets {resetLabel}
						</Text>
					) : null}
				</View>

				<View className="p-5">
					<UsageMeter
						label="Emails"
						unitLabel="emails"
						icon="mail"
						completedCount={usage.completedCount}
						reservedCount={usage.reservedCount}
						cap={usage.cap}
					/>
				</View>
				<View className="h-px bg-oat" />
				<View className="p-5">
					<UsageMeter
						label="Images"
						unitLabel="images"
						icon="image"
						completedCount={imageUsage.completedCount}
						reservedCount={imageUsage.reservedCount}
						cap={imageUsage.cap}
					/>
				</View>
				<View className="h-px bg-oat" />
				<View className="p-5">
					<UsageMeter
						label="AI assistant"
						unitLabel="requests"
						icon="zap"
						completedCount={aiUsage.completedUnits}
						reservedCount={aiUsage.reservedUnits}
						cap={aiUsage.cap}
					/>
				</View>
			</View>
		</View>
	);
};
