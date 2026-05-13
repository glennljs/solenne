import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import { SettingsSection } from "./SettingsSection";

type EmailUsageSectionProps = {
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

export const EmailUsageSection = ({ householdId }: EmailUsageSectionProps) => {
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
		<SettingsSection
			title="Email usage"
			description="Emails Solenne has processed from your forwarding inbox this month."
		>
			<div className="rounded-xl border border-oat bg-surface p-5">
				<div className="mb-4 flex items-baseline justify-between gap-3">
					<p className="m-0 text-sm font-medium text-espresso">
						{periodLabel}
					</p>
					{resetLabel ? (
						<p className="m-0 text-xs text-espresso-50">Resets {resetLabel}</p>
					) : null}
				</div>

				<div className="mb-2 flex items-baseline gap-2">
					<span className="font-display text-2xl font-medium leading-none text-espresso tabular-nums">
						{formatCount(usage.completedCount)}
					</span>
					<span className="text-sm text-espresso-50">
						{isUnlimited
							? "emails processed"
							: `of ${formatCount(cap as number)} emails`}
					</span>
				</div>

				{isUnlimited ? (
					<p className="m-0 text-xs text-espresso-50">
						You're on the unlimited plan — no monthly cap.
					</p>
				) : (
					<>
						<div
							className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-oat-light"
							role="progressbar"
							aria-valuemin={0}
							aria-valuemax={100}
							aria-valuenow={percent}
							aria-label="Email processing usage"
						>
							<div
								className={`h-full rounded-full transition-all ${
									nearCap ? "bg-espresso" : "bg-sage"
								}`}
								style={{ width: `${percent}%` }}
							/>
						</div>
						<div className="mt-2 flex items-center justify-between gap-3 text-xs text-espresso-50">
							<span>{percent}% used</span>
							{remaining !== undefined ? (
								<span>{formatCount(remaining)} left</span>
							) : null}
						</div>
					</>
				)}

				{usage.reservedCount > 0 ? (
					<div className="mt-4 flex items-center gap-2 border-t border-oat pt-3 text-xs text-espresso-50">
						<span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-sage" />
						<span>
							{formatCount(usage.reservedCount)} in progress — not yet counted
						</span>
					</div>
				) : null}
			</div>
		</SettingsSection>
	);
};
