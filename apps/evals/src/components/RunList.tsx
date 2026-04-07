import { formatPercent, formatRunTime } from "@/lib/format";
import type { RunListItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionCard } from "./SectionCard";

type RunListProps = {
	runs: RunListItem[];
	selectedRunId: string | null;
	onSelect: (runId: string) => void;
};

export const RunList = ({ runs, selectedRunId, onSelect }: RunListProps) => {
	return (
		<SectionCard title="Recent Runs" eyebrow="Artifacts">
			<div className="space-y-3">
				{runs.length === 0 ? (
					<div className="rounded-[22px] border border-dashed border-white/10 bg-black/10 px-4 py-6 text-sm leading-6 text-[var(--text-secondary)]">
						No output folders found yet. Launch a run to create a timestamped
						record under <code>evals/email/output</code>.
					</div>
				) : null}
				{runs.map((run) => {
					const isSelected = run.id === selectedRunId;
					return (
						<button
							type="button"
							key={run.id}
							onClick={() => onSelect(run.id)}
							className={cn(
								"w-full rounded-[22px] border px-4 py-3 text-left transition",
								isSelected
									? "border-[var(--accent)]/45 bg-[var(--accent-soft)]"
									: "border-white/8 bg-black/10 hover:border-white/16 hover:bg-white/3",
							)}
						>
							<div className="flex items-start justify-between gap-4">
								<div>
									<p className="font-mono text-xs text-[var(--muted)]">
										{formatRunTime(run.startedAt ?? run.id)}
									</p>
									<p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
										{run.model ?? "Model from env"}
									</p>
								</div>
								<span className="rounded-full border border-white/10 px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
									{run.preset || "custom"}
								</span>
							</div>
							<div className="mt-3 grid grid-cols-3 gap-2 text-sm text-[var(--text-secondary)]">
								<div>
									<p className="metric-label">Cases</p>
									<p>{run.selectedCaseCount ?? "—"}</p>
								</div>
								<div>
									<p className="metric-label">Strict F1</p>
									<p>{formatPercent(run.strictF1)}</p>
								</div>
								<div>
									<p className="metric-label">Semantic F1</p>
									<p>{formatPercent(run.semanticF1)}</p>
								</div>
							</div>
							{run.parseError ? (
								<p className="mt-3 text-xs text-[var(--danger)]">{run.parseError}</p>
							) : null}
						</button>
					);
				})}
			</div>
		</SectionCard>
	);
};
