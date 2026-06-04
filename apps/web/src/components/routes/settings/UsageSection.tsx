import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { LucideIcon } from "lucide-react";
import { ImageIcon, Mail, Sparkles } from "lucide-react";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import { SettingsSection } from "./SettingsSection";

type UsageSectionProps = {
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
	icon: LucideIcon;
	completedCount: number;
	reservedCount: number;
	cap: "unlimited" | number;
};

const UsageMeter = ({
	label,
	unitLabel,
	icon: Icon,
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
		<div className="flex flex-col gap-3">
			<div className="flex items-center justify-between gap-3">
				<div className="flex items-center gap-2">
					<span className="flex h-7 w-7 items-center justify-center rounded-full bg-oat-light text-espresso-75">
						<Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
					</span>
					<p className="m-0 text-sm font-medium text-espresso">{label}</p>
				</div>
				{isUnlimited ? (
					<span className="rounded-full bg-sage-light px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-sage-dark">
						Unlimited
					</span>
				) : null}
			</div>

			<div>
				<div className="flex items-baseline gap-1.5">
					<span className="font-display text-3xl font-medium leading-none text-espresso tabular-nums">
						{formatCount(completedCount)}
					</span>
					<span className="text-sm text-espresso-50">
						{isUnlimited
							? `${unitLabel} processed`
							: `of ${formatCount(numericCap as number)} ${unitLabel}`}
					</span>
				</div>
			</div>

			{!isUnlimited ? (
				<div>
					<div
						className="h-1.5 w-full overflow-hidden rounded-full bg-oat-light"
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
				</div>
			) : null}

			{reservedCount > 0 ? (
				<div className="flex items-center gap-2 text-xs text-espresso-50">
					<span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-sage" />
					<span>{formatCount(reservedCount)} in progress</span>
				</div>
			) : null}
		</div>
	);
};

export const UsageSection = ({ householdId }: UsageSectionProps) => {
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
		<SettingsSection
			title="Usage"
			description="Emails, image attachments, and AI assistance Solenne has handled for your household this month."
			action={
				<div className="flex items-center gap-2 text-xs text-espresso-50">
					<span className="font-medium text-espresso">{periodLabel}</span>
					{resetLabel ? (
						<>
							<span aria-hidden="true" className="text-espresso-50">
								·
							</span>
							<span>Resets {resetLabel}</span>
						</>
					) : null}
				</div>
			}
		>
			<div className="overflow-hidden rounded-xl border border-oat bg-surface">
				<div className="grid divide-y divide-oat md:grid-cols-3 md:divide-x md:divide-y-0">
					<div className="p-5">
						<UsageMeter
							label="Emails"
							unitLabel="emails"
							icon={Mail}
							completedCount={usage.completedCount}
							reservedCount={usage.reservedCount}
							cap={usage.cap}
						/>
					</div>
					<div className="p-5">
						<UsageMeter
							label="Images"
							unitLabel="images"
							icon={ImageIcon}
							completedCount={imageUsage.completedCount}
							reservedCount={imageUsage.reservedCount}
							cap={imageUsage.cap}
						/>
					</div>
					<div className="p-5">
						<UsageMeter
							label="AI assistant"
							unitLabel="requests"
							icon={Sparkles}
							completedCount={aiUsage.completedUnits}
							reservedCount={aiUsage.reservedUnits}
							cap={aiUsage.cap}
						/>
					</div>
				</div>
			</div>
		</SettingsSection>
	);
};
