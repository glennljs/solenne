import { useQuery } from "convex/react";
import { Text, View } from "react-native";

import { api } from "@/convex/api";
import type { Id } from "@convex/_generated/dataModel";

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

export const EmailUsageCard = ({ householdId }: EmailUsageCardProps) => {
	const usage = useQuery(api.email_usage.getHouseholdEmailUsage, {
		householdId,
	});

	if (!usage) return null;

	const isUnlimited = usage.cap === "unlimited";
	const cap = isUnlimited ? undefined : (usage.cap as number);
	const used = usage.completedCount + usage.reservedCount;
	const percent =
		cap && cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0;
	const periodLabel = formatPeriodLabel(usage.period);
	const resetLabel = formatResetLabel(usage.period);
	const remaining =
		typeof usage.remainingCount === "number" ? usage.remainingCount : undefined;
	const nearCap = !isUnlimited && percent >= 80;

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

				<View className="flex-row items-baseline gap-2">
					<Text className="text-espresso font-display text-[26px] leading-[30px]">
						{formatCount(usage.completedCount)}
					</Text>
					<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
						{isUnlimited
							? "emails processed"
							: `of ${formatCount(cap as number)} emails`}
					</Text>
				</View>

				{isUnlimited ? (
					<Text className="text-espresso-50 font-body text-[12px] leading-[16px] mt-2">
						You're on the unlimited plan — no monthly cap.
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

				{usage.reservedCount > 0 ? (
					<View className="flex-row items-center gap-2 border-t border-oat pt-3 mt-4">
						<View className="h-1.5 w-1.5 rounded-full bg-sage" />
						<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
							{formatCount(usage.reservedCount)} in progress — not yet counted
						</Text>
					</View>
				) : null}
			</View>
		</View>
	);
};
