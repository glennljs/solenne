import { buildCommandPreview } from "@/lib/command";
import { formatElapsed, formatRunTime } from "@/lib/format";
import type { ActiveRunStatus } from "@/lib/types";
import { SectionCard } from "./SectionCard";

type ActiveRunPanelProps = {
	activeRun: ActiveRunStatus;
};

export const ActiveRunPanel = ({ activeRun }: ActiveRunPanelProps) => {
	const isRunning = activeRun.status === "running";

	return (
		<SectionCard
			title={isRunning ? "Run In Progress" : "Latest Local Process"}
			eyebrow="Live Status"
			aside={
				<span
					className={`rounded-full px-3 py-1 text-xs font-semibold ${
						isRunning
							? "bg-[var(--accent)] text-[var(--accent-ink)]"
							: activeRun.status === "completed"
								? "bg-[var(--success-soft)] text-[var(--success)]"
								: "bg-[var(--danger-soft)] text-[var(--danger)]"
					}`}
				>
					{activeRun.status}
				</span>
			}
		>
			<div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_18rem]">
				<div className="rounded-[24px] border border-white/10 bg-black/15 p-4">
					<div className="flex flex-wrap gap-6 text-sm text-[var(--text-secondary)]">
						<div>
							<p className="metric-label">Started</p>
							<p>{formatRunTime(activeRun.startedAt)}</p>
						</div>
						<div>
							<p className="metric-label">Elapsed</p>
							<p>{formatElapsed(activeRun.startedAt, activeRun.endedAt)}</p>
						</div>
						<div>
							<p className="metric-label">Run ID</p>
							<p className="font-mono">{activeRun.runId}</p>
						</div>
						<div>
							<p className="metric-label">Prompt</p>
							<p>
								{activeRun.config.usePromptOverride
									? "override enabled"
									: "production default"}
							</p>
						</div>
					</div>
					<code className="mt-4 block whitespace-pre-wrap break-all rounded-[20px] border border-white/8 bg-[#06121d] px-4 py-3 font-mono text-sm text-[var(--text-primary)]">
						{buildCommandPreview(activeRun.config)}
					</code>
					<div className="mt-4 rounded-[20px] border border-white/8 bg-[#02070b] p-4">
						<p className="mb-2 text-[10px] uppercase tracking-[0.24em] text-[var(--muted)]">
							Live Output
						</p>
						<pre className="max-h-[24rem] overflow-auto whitespace-pre-wrap font-mono text-xs leading-6 text-[var(--text-primary)]">
							{activeRun.logLines.length > 0
								? activeRun.logLines.join("\n")
								: "No stdout yet. Enable verbose mode for richer live logs."}
						</pre>
					</div>
				</div>
				<div className="space-y-3 rounded-[24px] border border-white/10 bg-black/10 p-4 text-sm text-[var(--text-secondary)]">
					<p className="metric-label">Output directory</p>
					<p className="break-all font-mono">{activeRun.outputDir}</p>
					<p className="metric-label">Process command</p>
					<p className="break-all font-mono text-xs">{activeRun.command}</p>
					{activeRun.endedAt ? (
						<>
							<p className="metric-label">Finished</p>
							<p>{formatRunTime(activeRun.endedAt)}</p>
						</>
					) : null}
					{activeRun.exitCode !== null ? (
						<>
							<p className="metric-label">Exit code</p>
							<p>{activeRun.exitCode}</p>
						</>
					) : null}
				</div>
			</div>
		</SectionCard>
	);
};
