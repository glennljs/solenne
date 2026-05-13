import type { Id } from "@convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { Text, View } from "react-native";
import { api } from "@/convex/api";

type EmailUsageCardProps = {
	householdId: Id<"households">;
};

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
	completedCount: number;
	reservedCount: number;
	cap: "unlimited" | number;
	progressLabel: string;
};

const UsageMeter = ({
	label,
	unitLabel,
	completedCount,
	reservedCount,
	cap,
	progressLabel,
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
		<View>
			<View className="flex-row items-baseline justify-between mb-2">
				<Text className="text-espresso font-body-medium text-[14px] leading-[20px]">
					{label}
				</Text>
				<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
					{progressLabel}
				</Text>
			</View>
			<View className="flex-row items-baseline gap-2">
				<Text className="text-espresso font-display text-[26px] leading-[30px]">
					{formatCount(completedCount)}
				</Text>
				<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
					{isUnlimited
						? `${unitLabel} processed`
						: `of ${formatCount(numericCap as number)} ${unitLabel}`}
				</Text>
			</View>
			{isUnlimited ? (
				<Text className="text-espresso-50 font-body text-[12px] leading-[16px] mt-2">
					No monthly cap.
				</Text>
			) : (
				<>
					<View className="mt-3 h-1.5 w-full rounded-full bg-oat-light overflow-hidden">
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
				</>
			)}
			{reservedCount > 0 ? (
				<View className="flex-row items-center gap-2 mt-3">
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

	if (!usage || !imageUsage) return null;

	const periodLabel = formatPeriodLabel(usage.period);
	const resetLabel = formatResetLabel(usage.period);

	return (
		<View className="gap-2">
			<Text className="text-espresso-50 font-body-medium text-[11px] tracking-[1.1px] px-3">
				EMAIL USAGE
			</Text>
			<View className="bg-surface border-oat border rounded-xl p-4">
				<View className="flex-row items-baseline justify-between mb-3">
					<Text className="text-espresso font-body-medium text-[14px] leading-[20px]">
						{periodLabel}
					</Text>
					{resetLabel ? (
						<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
							Resets {resetLabel}
						</Text>
					) : null}
				</View>

				<View className="gap-5">
					<UsageMeter
						label="Emails"
						unitLabel="emails"
						completedCount={usage.completedCount}
						reservedCount={usage.reservedCount}
						cap={usage.cap}
						progressLabel="Messages"
					/>
					<View className="h-px bg-oat" />
					<UsageMeter
						label="Images"
						unitLabel="images"
						completedCount={imageUsage.completedCount}
						reservedCount={imageUsage.reservedCount}
						cap={imageUsage.cap}
						progressLabel="Relevant attachments"
					/>
				</View>
			</View>
		</View>
	);
};
