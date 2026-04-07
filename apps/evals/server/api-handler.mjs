import { getPromptTemplate } from "../../../evals/email/prompt.mjs";
import { getRunDetail, listRuns } from "./eval-store.mjs";
import { getCurrentRun, startRun } from "./eval-runner.mjs";
import { readJsonBody, sendJson } from "./shared.mjs";

export async function handleApiRequest(request, response) {
	const url = new URL(request.url ?? "/", "http://localhost");

	try {
		if (request.method === "GET" && url.pathname === "/api/runs") {
			const runs = await listRuns();
			sendJson(response, 200, { runs });
			return true;
		}

		if (request.method === "GET" && url.pathname === "/api/runs/active") {
			sendJson(response, 200, { activeRun: getCurrentRun() });
			return true;
		}

		if (request.method === "GET" && url.pathname === "/api/prompt-template") {
			sendJson(response, 200, { promptTemplate: getPromptTemplate() });
			return true;
		}

		if (request.method === "POST" && url.pathname === "/api/runs") {
			const config = await readJsonBody(request);
			const activeRun = await startRun(config);
			sendJson(response, 201, { activeRun });
			return true;
		}

		if (request.method === "GET" && url.pathname.startsWith("/api/runs/")) {
			const runId = url.pathname.replace("/api/runs/", "");
			const runDetail = await getRunDetail(runId);
			if (!runDetail) {
				sendJson(response, 404, { error: "Run not found." });
				return true;
			}
			sendJson(response, 200, runDetail);
			return true;
		}
	} catch (error) {
		sendJson(response, error.statusCode ?? 500, {
			error: error instanceof Error ? error.message : "Unexpected server error.",
		});
		return true;
	}

	return false;
}
