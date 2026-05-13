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
		<div>
			<div className="mb-2 flex items-baseline justify-between gap-3">
				<p className="m-0 text-sm font-medium text-espresso">{label}</p>
				<span className="text-xs text-espresso-50">{progressLabel}</span>
			</div>
			<div className="flex items-baseline gap-2">
				<span className="font-display text-2xl font-medium leading-none text-espresso tabular-nums">
					{formatCount(completedCount)}
				</span>
				<span className="text-sm text-espresso-50">
					{isUnlimited
						? `${unitLabel} processed`
						: `of ${formatCount(numericCap as number)} ${unitLabel}`}
				</span>
			</div>
			{isUnlimited ? (
				<p className="m-0 mt-2 text-xs text-espresso-50">No monthly cap.</p>
			) : (
				<>
					<div
						className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-oat-light"
						role="progressbar"
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={percent}
						aria-label={`${label} usage`}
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
			{reservedCount > 0 ? (
				<div className="mt-3 flex items-center gap-2 text-xs text-espresso-50">
					<span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-sage" />
					<span>{formatCount(reservedCount)} in progress</span>
				</div>
			) : null}
		</div>
	);
};

export const EmailUsageSection = ({ householdId }: EmailUsageSectionProps) => {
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
		<SettingsSection
			title="Email usage"
			description="Emails and relevant image attachments Solenne has processed from your forwarding inbox this month."
		>
			<div className="rounded-xl border border-oat bg-surface p-5">
				<div className="mb-4 flex items-baseline justify-between gap-3">
					<p className="m-0 text-sm font-medium text-espresso">{periodLabel}</p>
					{resetLabel ? (
						<p className="m-0 text-xs text-espresso-50">Resets {resetLabel}</p>
					) : null}
				</div>

				<div className="grid gap-5 md:grid-cols-2">
					<UsageMeter
						label="Emails"
						unitLabel="emails"
						completedCount={usage.completedCount}
						reservedCount={usage.reservedCount}
						cap={usage.cap}
						progressLabel="Messages"
					/>
					<UsageMeter
						label="Images"
						unitLabel="images"
						completedCount={imageUsage.completedCount}
						reservedCount={imageUsage.reservedCount}
						cap={imageUsage.cap}
						progressLabel="Relevant attachments"
					/>
				</div>
			</div>
		</SettingsSection>
	);
};
