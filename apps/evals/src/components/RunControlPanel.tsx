import { buildCommandPreview } from "@/lib/command";
import type { LaunchEvalRequest } from "@/lib/types";
import { SectionCard } from "./SectionCard";

type RunControlPanelProps = {
	config: LaunchEvalRequest;
	defaultPromptTemplate: string;
	isLaunching: boolean;
	isRunning: boolean;
	errorMessage: string | null;
	onChange: (next: LaunchEvalRequest) => void;
	onLaunch: () => void;
};

const applyQuickPreset = (
	config: LaunchEvalRequest,
	preset: "smoke" | "review" | "blank",
) => {
	if (preset === "smoke") {
		return {
			...config,
			preset: "smoke",
			casesPerCategory: "2",
			maxCases: "",
			tags: "",
			caseIds: "",
			semanticJudge: false,
			judgeModel: "",
		};
	}

	if (preset === "review") {
		return {
			...config,
			preset: "",
			casesPerCategory: "",
			maxCases: "12",
			tags: "ambiguous,bad-english,format-noise",
			caseIds: "",
			semanticJudge: true,
			judgeModel: config.judgeModel,
		};
	}

	return {
		...config,
		preset: "",
		casesPerCategory: "",
		maxCases: "",
		tags: "",
		caseIds: "",
		semanticJudge: false,
		judgeModel: "",
	};
};

export const RunControlPanel = ({
	config,
	defaultPromptTemplate,
	isLaunching,
	isRunning,
	errorMessage,
	onChange,
	onLaunch,
}: RunControlPanelProps) => {
	const updateField = <K extends keyof LaunchEvalRequest>(
		field: K,
		value: LaunchEvalRequest[K],
	) => onChange({ ...config, [field]: value });

	return (
		<SectionCard
			title="Run Controls"
			eyebrow="Local Runner"
			aside={
				<button
					type="button"
					onClick={onLaunch}
					disabled={isLaunching || isRunning}
					className="rounded-full border border-[var(--accent)]/45 bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-bright)] disabled:cursor-not-allowed disabled:opacity-50"
				>
					{isLaunching ? "Launching…" : isRunning ? "Run In Progress" : "Run Eval"}
				</button>
			}
		>
			<div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
				<div className="space-y-5">
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							className="quick-chip"
							onClick={() => onChange(applyQuickPreset(config, "smoke"))}
						>
							Smoke
						</button>
						<button
							type="button"
							className="quick-chip"
							onClick={() => onChange(applyQuickPreset(config, "review"))}
						>
							Review Slice
						</button>
						<button
							type="button"
							className="quick-chip"
							onClick={() => onChange(applyQuickPreset(config, "blank"))}
						>
							Custom
						</button>
					</div>
					<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
						<label className="field">
							<span>Model</span>
							<input
								value={config.model}
								onChange={(event) => updateField("model", event.target.value)}
								placeholder="Leave blank to use env"
							/>
						</label>
						<label className="field">
							<span>Temperature</span>
							<input
								value={config.temperature}
								onChange={(event) =>
									updateField("temperature", event.target.value)
								}
								placeholder="0.1"
							/>
						</label>
						<label className="field">
							<span>Preset</span>
							<select
								value={config.preset}
								onChange={(event) => updateField("preset", event.target.value)}
							>
								<option value="">Custom</option>
								<option value="smoke">Smoke</option>
							</select>
						</label>
						<label className="field">
							<span>Cases Per Category</span>
							<input
								value={config.casesPerCategory}
								onChange={(event) =>
									updateField("casesPerCategory", event.target.value)
								}
								placeholder="2"
							/>
						</label>
						<label className="field">
							<span>Max Cases</span>
							<input
								value={config.maxCases}
								onChange={(event) => updateField("maxCases", event.target.value)}
								placeholder="10"
							/>
						</label>
						<label className="field md:col-span-2">
							<span>Tags</span>
							<input
								value={config.tags}
								onChange={(event) => updateField("tags", event.target.value)}
								placeholder="ambiguous,bad-english"
							/>
						</label>
						<label className="field md:col-span-2">
							<span>Case IDs</span>
							<input
								value={config.caseIds}
								onChange={(event) => updateField("caseIds", event.target.value)}
								placeholder="single-event-school-concert"
							/>
						</label>
						<label className="field">
							<span>Judge Model</span>
							<input
								value={config.judgeModel}
								onChange={(event) =>
									updateField("judgeModel", event.target.value)
								}
								placeholder="optional"
								disabled={!config.semanticJudge}
							/>
						</label>
					</div>
					<div className="grid gap-3 md:grid-cols-4">
						<label className="toggle-row">
							<input
								type="checkbox"
								checked={config.usePromptOverride}
								onChange={(event) =>
									updateField("usePromptOverride", event.target.checked)
								}
							/>
							<span>Use prompt override</span>
						</label>
						<label className="toggle-row">
							<input
								type="checkbox"
								checked={config.semanticJudge}
								onChange={(event) =>
									updateField("semanticJudge", event.target.checked)
								}
							/>
							<span>Semantic judge</span>
						</label>
						<label className="toggle-row">
							<input
								type="checkbox"
								checked={config.verbose}
								onChange={(event) =>
									updateField("verbose", event.target.checked)
								}
							/>
							<span>Verbose stdout</span>
						</label>
						<label className="toggle-row">
							<input
								type="checkbox"
								checked={config.logPrompt}
								onChange={(event) =>
									updateField("logPrompt", event.target.checked)
								}
							/>
							<span>Log prompts</span>
						</label>
						<label className="toggle-row">
							<input
								type="checkbox"
								checked={config.logRawText}
								onChange={(event) =>
									updateField("logRawText", event.target.checked)
								}
							/>
							<span>Log raw text</span>
						</label>
					</div>
					<div className="rounded-[24px] border border-white/8 bg-black/12 p-4">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div>
								<p className="text-[10px] uppercase tracking-[0.24em] text-[var(--muted)]">
									Prompt Variant Editor
								</p>
								<p className="mt-1 text-sm text-[var(--text-secondary)]">
									Edits here only apply when prompt override is enabled. The
									production prompt source stays untouched.
								</p>
							</div>
							<button
								type="button"
								className="quick-chip"
								onClick={() =>
									updateField("promptTemplate", defaultPromptTemplate)
								}
								disabled={!defaultPromptTemplate}
							>
								Reset To Current Prompt
							</button>
						</div>
						<label className="field mt-4">
							<span>Prompt instructions</span>
							<textarea
								value={config.promptTemplate}
								onChange={(event) =>
									updateField("promptTemplate", event.target.value)
								}
								className="min-h-[24rem] rounded-[20px] border border-white/8 bg-[#02070b] px-4 py-3 font-mono text-sm leading-6 text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]/55"
								placeholder="Loading current production prompt…"
							/>
						</label>
					</div>
					{errorMessage ? (
						<p className="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]">
							{errorMessage}
						</p>
					) : null}
				</div>
				<div className="rounded-[24px] border border-white/8 bg-black/15 p-4">
					<p className="text-[10px] uppercase tracking-[0.28em] text-[var(--muted)]">
						Command Preview
					</p>
					<code className="mt-3 block whitespace-pre-wrap break-all font-mono text-sm leading-6 text-[var(--text-primary)]">
						{buildCommandPreview(config)}
					</code>
					<p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
						The runner always writes into a new timestamped directory under{" "}
						<code>evals/email/output</code>. If model is blank, the existing env
						configuration stays in control. Prompt variants are stored with the
						run so you can manually promote a tested prompt later.
					</p>
				</div>
			</div>
		</SectionCard>
	);
};
