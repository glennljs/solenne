import { formatCount, formatPercent, formatRunTime } from "@/lib/format";
import type { EvalCaseScore, RunDetail } from "@/lib/types";
import { MetricStrip } from "./MetricStrip";
import { SectionCard } from "./SectionCard";

type RunSummaryProps = {
	runDetail: RunDetail | null;
	searchQuery: string;
	selectedCaseId: string | null;
	onSearchQueryChange: (value: string) => void;
	onSelectCase: (caseId: string) => void;
};

const filterCases = (cases: EvalCaseScore[], searchQuery: string) => {
	const query = searchQuery.trim().toLowerCase();
	if (!query) return cases;
	return cases.filter((caseScore) => {
		return (
			caseScore.caseId.toLowerCase().includes(query) ||
			caseScore.description.toLowerCase().includes(query) ||
			caseScore.tags.some((tag) => tag.toLowerCase().includes(query))
		);
	});
};

export const RunSummary = ({
	runDetail,
	searchQuery,
	selectedCaseId,
	onSearchQueryChange,
	onSelectCase,
}: RunSummaryProps) => {
	if (!runDetail) {
		return (
			<SectionCard title="Run Detail" eyebrow="Inspector">
				<p className="text-sm leading-7 text-[var(--text-secondary)]">
					Select a run to inspect metrics, worst cases, and case-level diffs.
				</p>
			</SectionCard>
		);
	}

	if (runDetail.parseError || !runDetail.report) {
		return (
			<SectionCard title="Run Detail" eyebrow="Inspector">
				<p className="rounded-[20px] border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]">
					{runDetail.parseError ?? "The selected run does not contain a valid report."}
				</p>
			</SectionCard>
		);
	}

	const { report } = runDetail;
	const filteredCases = filterCases(report.strictCaseScores, searchQuery);
	const selectedCase =
		report.strictCaseScores.find((caseScore) => caseScore.caseId === selectedCaseId) ??
		filteredCases[0] ??
		null;

	return (
		<div className="space-y-5">
			<SectionCard
				title={report.runConfig.model || "Model from env"}
				eyebrow="Run Summary"
				aside={
					<p className="font-mono text-xs text-[var(--muted)]">
						{formatRunTime(runDetail.startedAt ?? runDetail.id)}
					</p>
				}
			>
				<div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
					<div className="space-y-4">
						<MetricStrip
							label="Strict"
							aggregate={report.strictAggregate}
							tone="primary"
						/>
						<MetricStrip
							label="Semantic Adjusted"
							aggregate={report.semanticAggregate}
							tone="secondary"
						/>
					</div>
					<div className="rounded-[24px] border border-white/10 bg-black/12 p-4 text-sm text-[var(--text-secondary)]">
						<p className="metric-label">Selection</p>
						<div className="mt-2 grid gap-2">
							<p>Preset: {report.selection.preset ?? "custom"}</p>
							<p>Cases: {formatCount(report.selection.selectedCaseCount)}</p>
							<p>Seed: {report.selection.randomSeed}</p>
							<p>
								Judge:{" "}
								{report.runConfig.semanticJudge
									? report.runConfig.semanticJudge.model
									: "disabled"}
							</p>
							<p>
								Prompt:{" "}
								{report.runConfig.promptOverride?.enabled
									? "override file"
									: "production default"}
							</p>
							<p>
								Errors:{" "}
								{formatCount(report.strictAggregate.totals.errorCount)}
							</p>
							<p>
								Rescues:{" "}
								{formatCount(
									report.semanticAggregate?.totals.semanticRescueCount ??
										report.strictAggregate.totals.semanticRescueCount,
								)}
							</p>
						</div>
					</div>
				</div>
			</SectionCard>
			<div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
				<SectionCard title="Case Table" eyebrow="Searchable">
					<div className="space-y-4">
						<label className="field">
							<span>Filter cases</span>
							<input
								value={searchQuery}
								onChange={(event) => onSearchQueryChange(event.target.value)}
								placeholder="case id, tag, or description"
							/>
						</label>
						<div className="overflow-hidden rounded-[22px] border border-white/8">
							<div className="max-h-[32rem] overflow-auto">
								<table className="w-full border-collapse text-left text-sm">
									<thead className="sticky top-0 bg-[#0f1720]">
										<tr className="text-[var(--muted)]">
											<th className="px-4 py-3 font-medium">Case</th>
											<th className="px-4 py-3 font-medium">Tags</th>
											<th className="px-4 py-3 font-medium">TP / FP / FN</th>
											<th className="px-4 py-3 font-medium">Match</th>
										</tr>
									</thead>
									<tbody>
										{filteredCases.map((caseScore) => {
											const isSelected =
												selectedCase?.caseId === caseScore.caseId;
											return (
												<tr
													key={caseScore.caseId}
													onClick={() => onSelectCase(caseScore.caseId)}
													className={`cursor-pointer border-t border-white/6 transition hover:bg-white/4 ${
														isSelected ? "bg-[var(--accent-soft)]/65" : ""
													}`}
												>
													<td className="px-4 py-3 align-top">
														<p className="font-medium text-[var(--text-primary)]">
															{caseScore.caseId}
														</p>
														<p className="mt-1 text-xs text-[var(--text-secondary)]">
															{caseScore.description}
														</p>
													</td>
													<td className="px-4 py-3 align-top">
														<div className="flex flex-wrap gap-1.5">
															{caseScore.tags.map((tag) => (
																<span
																	key={tag}
																	className="rounded-full border border-white/10 px-2 py-1 text-[11px]"
																>
																	{tag}
																</span>
															))}
														</div>
													</td>
													<td className="px-4 py-3 align-top font-mono text-xs text-[var(--text-secondary)]">
														{caseScore.truePositive} / {caseScore.falsePositive} /{" "}
														{caseScore.falseNegative}
													</td>
													<td className="px-4 py-3 align-top">
														<div className="space-y-1">
															<p className="font-medium text-[var(--text-primary)]">
																{caseScore.exactMatch
																	? "Exact"
																	: `${formatCount(caseScore.fieldMismatchCount)} mismatches`}
															</p>
															<p className="text-xs text-[var(--text-secondary)]">
																{caseScore.error
																	? `Error: ${caseScore.error}`
																	: `Rescues ${formatCount(caseScore.semanticRescueCount)}`}
															</p>
														</div>
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
						</div>
					</div>
				</SectionCard>
				<div className="space-y-5">
					<SectionCard title="Worst Cases" eyebrow="Strict Aggregate">
						<div className="space-y-3">
							{report.strictAggregate.worstCases.slice(0, 5).map((worstCase) => (
								<div
									key={worstCase.caseId}
									className="rounded-[20px] border border-white/8 bg-black/12 px-4 py-3"
								>
									<p className="font-medium text-[var(--text-primary)]">
										{worstCase.caseId}
									</p>
									<p className="mt-1 text-sm text-[var(--text-secondary)]">
										{worstCase.description}
									</p>
									<p className="mt-2 font-mono text-xs text-[var(--muted)]">
										Missing {worstCase.falseNegative} · Extra{" "}
										{worstCase.falsePositive} · Mismatches{" "}
										{worstCase.fieldMismatchCount}
									</p>
								</div>
							))}
						</div>
					</SectionCard>
					<SectionCard title="Selected Case" eyebrow="Diff View">
						{selectedCase ? (
							<div className="space-y-4 text-sm text-[var(--text-secondary)]">
								<div>
									<p className="text-base font-semibold text-[var(--text-primary)]">
										{selectedCase.caseId}
									</p>
									<p className="mt-1">{selectedCase.description}</p>
								</div>
								<div className="grid gap-3 md:grid-cols-3">
									<div className="rounded-[18px] border border-white/8 bg-black/12 p-3">
										<p className="metric-label">Missing</p>
										<ul className="mt-2 space-y-1">
											{selectedCase.missing.length > 0 ? (
												selectedCase.missing.map((candidate) => (
													<li key={candidate.title}>{candidate.title}</li>
												))
											) : (
												<li>None</li>
											)}
										</ul>
									</div>
									<div className="rounded-[18px] border border-white/8 bg-black/12 p-3">
										<p className="metric-label">Extra</p>
										<ul className="mt-2 space-y-1">
											{selectedCase.extra.length > 0 ? (
												selectedCase.extra.map((candidate) => (
													<li key={candidate.title}>{candidate.title}</li>
												))
											) : (
												<li>None</li>
											)}
										</ul>
									</div>
									<div className="rounded-[18px] border border-white/8 bg-black/12 p-3">
										<p className="metric-label">Field Mismatches</p>
										<ul className="mt-2 space-y-1">
											{selectedCase.fieldMismatches.length > 0 ? (
												selectedCase.fieldMismatches
													.slice(0, 6)
													.map((mismatch) => (
														<li key={`${mismatch.title}:${mismatch.field}`}>
															{mismatch.title} ({mismatch.field})
														</li>
													))
											) : (
												<li>None</li>
											)}
										</ul>
									</div>
								</div>
								{selectedCase.semanticRescues &&
								selectedCase.semanticRescues.length > 0 ? (
									<div className="rounded-[18px] border border-[var(--accent-2)]/30 bg-[var(--accent-2-soft)]/80 p-3">
										<p className="metric-label">Semantic Rescues</p>
										<ul className="mt-2 space-y-2">
											{selectedCase.semanticRescues.map((rescue) => (
												<li key={`${rescue.expectedTitle}:${rescue.predictedTitle}`}>
													<p className="font-medium text-[var(--text-primary)]">
														{rescue.expectedTitle} &lt;= {rescue.predictedTitle}
													</p>
													<p>{rescue.rationale}</p>
												</li>
											))}
										</ul>
									</div>
								) : null}
							</div>
						) : (
							<p className="text-sm text-[var(--text-secondary)]">
								Select a case row to inspect exact misses and mismatches.
							</p>
						)}
					</SectionCard>
				</div>
			</div>
			<SectionCard title="Per-Tag Breakdown" eyebrow="Strict Aggregate">
				<div className="overflow-hidden rounded-[22px] border border-white/8">
					<div className="max-h-[24rem] overflow-auto">
						<table className="w-full border-collapse text-left text-sm">
							<thead className="sticky top-0 bg-[#0f1720]">
								<tr className="text-[var(--muted)]">
									<th className="px-4 py-3 font-medium">Tag</th>
									<th className="px-4 py-3 font-medium">Cases</th>
									<th className="px-4 py-3 font-medium">Exact</th>
									<th className="px-4 py-3 font-medium">TP</th>
									<th className="px-4 py-3 font-medium">FP</th>
									<th className="px-4 py-3 font-medium">FN</th>
									<th className="px-4 py-3 font-medium">Mismatches</th>
								</tr>
							</thead>
							<tbody>
								{Object.entries(report.strictAggregate.perTag).map(([tag, row]) => (
									<tr key={tag} className="border-t border-white/6">
										<td className="px-4 py-3 text-[var(--text-primary)]">{tag}</td>
										<td className="px-4 py-3">{formatCount(row.cases)}</td>
										<td className="px-4 py-3">
											{formatPercent(
												row.cases && row.exactMatches !== undefined
													? row.exactMatches / row.cases
													: null,
											)}
										</td>
										<td className="px-4 py-3">{formatCount(row.truePositive)}</td>
										<td className="px-4 py-3">{formatCount(row.falsePositive)}</td>
										<td className="px-4 py-3">{formatCount(row.falseNegative)}</td>
										<td className="px-4 py-3">
											{formatCount(row.fieldMismatchCount)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
			</SectionCard>
		</div>
	);
};
