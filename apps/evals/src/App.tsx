import { useEffect, useState } from "react";
import {
	getActiveRun,
	getPromptTemplate,
	getRunDetail,
	launchRun,
	listRuns,
} from "@/lib/api";
import type {
	ActiveRunStatus,
	LaunchEvalRequest,
	RunDetail,
	RunListItem,
} from "@/lib/types";
import { ActiveRunPanel } from "./components/ActiveRunPanel";
import { RunControlPanel } from "./components/RunControlPanel";
import { RunList } from "./components/RunList";
import { RunSummary } from "./components/RunSummary";

const defaultConfig: LaunchEvalRequest = {
	model: "",
	temperature: "0.1",
	preset: "smoke",
	casesPerCategory: "2",
	maxCases: "",
	tags: "",
	caseIds: "",
	semanticJudge: false,
	judgeModel: "",
	verbose: true,
	logPrompt: false,
	logRawText: false,
	usePromptOverride: false,
	promptTemplate: "",
};

export const App = () => {
	const [config, setConfig] = useState<LaunchEvalRequest>(defaultConfig);
	const [runs, setRuns] = useState<RunListItem[]>([]);
	const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
	const [runDetail, setRunDetail] = useState<RunDetail | null>(null);
	const [activeRun, setActiveRun] = useState<ActiveRunStatus | null>(null);
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
	const [isLaunching, setIsLaunching] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [defaultPromptTemplate, setDefaultPromptTemplate] = useState("");

	const refreshRuns = async (preferredRunId?: string) => {
		try {
			const nextRuns = await listRuns();
			setRuns(nextRuns);
			setSelectedRunId((current) => {
				if (preferredRunId && nextRuns.some((run) => run.id === preferredRunId)) {
					return preferredRunId;
				}
				if (current && nextRuns.some((run) => run.id === current)) {
					return current;
				}
				return nextRuns[0]?.id ?? null;
			});
		} catch (error) {
			setErrorMessage(
				error instanceof Error ? error.message : "Failed to load recent runs.",
			);
		}
	};

	useEffect(() => {
		void refreshRuns();
	}, []);

	useEffect(() => {
		let cancelled = false;
		void getPromptTemplate()
			.then((promptTemplate) => {
				if (cancelled) return;
				setDefaultPromptTemplate(promptTemplate);
				setConfig((current) =>
					current.promptTemplate.trim().length > 0
						? current
						: { ...current, promptTemplate },
				);
			})
			.catch((error) => {
				if (cancelled) return;
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Failed to load the current production prompt.",
				);
			});

		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		if (!selectedRunId) {
			setRunDetail(null);
			return;
		}

		let cancelled = false;
		void getRunDetail(selectedRunId)
			.then((detail) => {
				if (cancelled) return;
				setRunDetail(detail);
				setSelectedCaseId(detail.report?.strictCaseScores[0]?.caseId ?? null);
			})
			.catch((error) => {
				if (cancelled) return;
				setErrorMessage(
					error instanceof Error ? error.message : "Failed to load run detail.",
				);
			});

		return () => {
			cancelled = true;
		};
	}, [selectedRunId]);

	useEffect(() => {
		let cancelled = false;
		const tick = async () => {
			try {
				const nextActiveRun = await getActiveRun();
				if (cancelled) return;
				setActiveRun((current) => {
					if (
						current?.status === "running" &&
						nextActiveRun &&
						nextActiveRun.status !== "running"
					) {
						void refreshRuns(nextActiveRun.runId);
					}
					return nextActiveRun;
				});
			} catch (error) {
				if (cancelled) return;
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Failed to load active process status.",
				);
			}
		};

		void tick();
		const interval = window.setInterval(() => {
			void tick();
		}, 1000);
		return () => {
			cancelled = true;
			window.clearInterval(interval);
		};
	}, []);

	useEffect(() => {
		const interval = window.setInterval(() => {
			void refreshRuns();
		}, 5000);
		return () => window.clearInterval(interval);
	}, []);

	const handleLaunch = async () => {
		setIsLaunching(true);
		setErrorMessage(null);
		try {
			const nextActiveRun = await launchRun(config);
			setActiveRun(nextActiveRun);
		} catch (error) {
			setErrorMessage(
				error instanceof Error ? error.message : "Failed to launch eval run.",
			);
		} finally {
			setIsLaunching(false);
		}
	};

	return (
		<div className="min-h-screen bg-[var(--page-bg)] text-[var(--text-primary)]">
			<div className="mx-auto flex min-h-screen max-w-[1580px] flex-col px-4 py-6 md:px-6 lg:px-10">
				<header className="mb-6 grid gap-4 rounded-[32px] border border-white/10 bg-[var(--panel-strong)]/92 px-6 py-6 shadow-[var(--shadow-card)] backdrop-blur-sm lg:grid-cols-[minmax(0,1fr)_24rem]">
					<div>
						<p className="text-[11px] uppercase tracking-[0.36em] text-[var(--muted)]">
							Solenne Local Ops
						</p>
						<h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-[-0.04em] text-white md:text-5xl">
							Run, compare, and inspect email evals without leaving the repo.
						</h1>
						<p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--text-secondary)] md:text-base">
							A local control room for the offline harness. Launch runs, watch
							process status, and inspect exact misses from the existing
							timestamped artifacts under <code>evals/email/output</code>.
						</p>
					</div>
					<div className="rounded-[28px] border border-white/10 bg-black/14 p-5">
						<p className="text-[10px] uppercase tracking-[0.28em] text-[var(--muted)]">
							Session
						</p>
						<div className="mt-4 grid gap-3 text-sm text-[var(--text-secondary)]">
							<p>{runs.length} completed runs discovered</p>
							<p>
								{activeRun?.status === "running"
									? `Active process: ${activeRun.runId}`
									: "No active process"}
							</p>
							<p>Scope: email extraction only</p>
							<p>Runtime: local UI + built-in local API</p>
						</div>
					</div>
				</header>

				<RunControlPanel
					config={config}
					defaultPromptTemplate={defaultPromptTemplate}
					isLaunching={isLaunching}
					isRunning={activeRun?.status === "running"}
					errorMessage={errorMessage}
					onChange={setConfig}
					onLaunch={handleLaunch}
				/>

				<div className="mt-6 grid flex-1 gap-6 xl:grid-cols-[24rem_minmax(0,1fr)]">
					<div className="space-y-6">
						<RunList
							runs={runs}
							selectedRunId={selectedRunId}
							onSelect={setSelectedRunId}
						/>
					</div>
					<div className="space-y-6">
						{activeRun ? <ActiveRunPanel activeRun={activeRun} /> : null}
						<RunSummary
							runDetail={runDetail}
							searchQuery={searchQuery}
							selectedCaseId={selectedCaseId}
							onSearchQueryChange={setSearchQuery}
							onSelectCase={setSelectedCaseId}
						/>
					</div>
				</div>
			</div>
		</div>
	);
};
