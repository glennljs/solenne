import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
	Card,
	EmptyState,
	LoadingState,
	PageHeader,
	StatusPill,
} from "@solenne/ui";
import { useQuery } from "convex/react";
import { AssistantPanel } from "./AssistantPanel";
import { ItemsResultList } from "./ItemsResultList";
import { QuickCreatePanel } from "./QuickCreatePanel";

export function DevAssistantPage() {
	const household = useQuery(api.households.getCurrentHousehold);

	if (household === undefined) {
		return <LoadingState fullScreen label="Loading household" />;
	}
	if (household === null) {
		return (
			<EmptyState
				description="Create or join a household first, then return to /dev-assistant."
				title="No active household"
			/>
		);
	}

	const householdId = household._id;

	return (
		<div className="mx-auto w-full max-w-6xl space-y-6 pb-24 lg:pb-0">
			<PageHeader
				description="Manual harness for quickcreate.parse and the in-app assistant. Not linked in nav."
				eyebrow="Dev tools"
				title="NL backend test harness"
			/>

			<MeterStrip householdId={householdId} />

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<QuickCreatePanel householdId={householdId} />
				</Card>
				<Card>
					<AssistantPanel householdId={householdId} />
				</Card>
			</div>

			<ItemsResultList householdId={householdId} />
		</div>
	);
}

function MeterStrip({ householdId }: { householdId: Id<"households"> }) {
	const meter = useQuery(api.ai_usage.getHouseholdAiUsage, { householdId });

	return (
		<Card padding="sm">
			<div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
				<span className="font-medium text-espresso">AI usage meter</span>
				{meter === undefined ? (
					<span className="text-espresso-50">loading…</span>
				) : (
					<>
						<Metric label="period" value={meter.period} />
						<Metric
							label="cap"
							value={
								meter.cap === "unlimited" ? "unlimited" : String(meter.cap)
							}
						/>
						<Metric label="completed" value={String(meter.completedUnits)} />
						<Metric label="reserved" value={String(meter.reservedUnits)} />
						<span className="flex items-center gap-2">
							<span className="text-espresso-50">remaining</span>
							<StatusPill
								tone={
									meter.remainingUnits === "unlimited" ||
									meter.remainingUnits > 0
										? "success"
										: "danger"
								}
							>
								{meter.remainingUnits === "unlimited"
									? "unlimited"
									: String(meter.remainingUnits)}
							</StatusPill>
						</span>
					</>
				)}
			</div>
		</Card>
	);
}

function Metric({ label, value }: { label: string; value: string }) {
	return (
		<span className="flex items-center gap-2">
			<span className="text-espresso-50">{label}</span>
			<span className="font-medium text-espresso">{value}</span>
		</span>
	);
}
