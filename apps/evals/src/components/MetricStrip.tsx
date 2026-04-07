import { formatCount, formatPercent } from "@/lib/format";
import type { AggregateSection } from "@/lib/types";

type MetricStripProps = {
	label: string;
	aggregate: AggregateSection | null;
	tone: "primary" | "secondary";
};

const toneClass = {
	primary: "border-[var(--accent)]/35 bg-[var(--accent-soft)]/90",
	secondary: "border-[var(--accent-2)]/30 bg-[var(--accent-2-soft)]/85",
};

export const MetricStrip = ({ label, aggregate, tone }: MetricStripProps) => {
	if (!aggregate) return null;

	return (
		<div className={`rounded-[24px] border p-4 ${toneClass[tone]}`}>
			<div className="mb-4 flex items-center justify-between">
				<p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
					{label}
				</p>
				<p className="font-mono text-xs text-[var(--text-secondary)]">
					{formatCount(aggregate.totals.cases)} cases
				</p>
			</div>
			<div className="grid gap-3 md:grid-cols-4">
				<div>
					<p className="metric-label">F1</p>
					<p className="metric-value">{formatPercent(aggregate.metrics.f1)}</p>
				</div>
				<div>
					<p className="metric-label">Precision</p>
					<p className="metric-value">
						{formatPercent(aggregate.metrics.precision)}
					</p>
				</div>
				<div>
					<p className="metric-label">Recall</p>
					<p className="metric-value">{formatPercent(aggregate.metrics.recall)}</p>
				</div>
				<div>
					<p className="metric-label">Exact Match</p>
					<p className="metric-value">
						{formatPercent(aggregate.metrics.exactMatchRate)}
					</p>
				</div>
			</div>
			<div className="mt-4 grid gap-2 text-sm text-[var(--text-secondary)] md:grid-cols-4">
				<p>TP {formatCount(aggregate.totals.truePositive)}</p>
				<p>FP {formatCount(aggregate.totals.falsePositive)}</p>
				<p>FN {formatCount(aggregate.totals.falseNegative)}</p>
				<p>Mismatches {formatCount(aggregate.totals.fieldMismatchCount)}</p>
			</div>
		</div>
	);
};
