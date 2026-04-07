import type {
	ActiveRunStatus,
	LaunchEvalRequest,
	RunDetail,
	RunListItem,
} from "./types";

const requestJson = async <T>(input: RequestInfo, init?: RequestInit) => {
	const response = await fetch(input, init);
	if (!response.ok) {
		const errorBody = (await response.json().catch(() => null)) as
			| { error?: string }
			| null;
		throw new Error(errorBody?.error ?? `Request failed with ${response.status}`);
	}
	return (await response.json()) as T;
};

export const listRuns = async () =>
	requestJson<{ runs: RunListItem[] }>("/api/runs").then((payload) => payload.runs);

export const getRunDetail = async (runId: string) =>
	requestJson<RunDetail>(`/api/runs/${runId}`);

export const getActiveRun = async () =>
	requestJson<{ activeRun: ActiveRunStatus | null }>("/api/runs/active").then(
		(payload) => payload.activeRun,
	);

export const getPromptTemplate = async () =>
	requestJson<{ promptTemplate: string }>("/api/prompt-template").then(
		(payload) => payload.promptTemplate,
	);

export const launchRun = async (config: LaunchEvalRequest) =>
	requestJson<{ activeRun: ActiveRunStatus }>("/api/runs", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify(config),
	}).then((payload) => payload.activeRun);
