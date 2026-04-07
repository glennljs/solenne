import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const APP_ROOT = path.resolve(__dirname, "..");
export const REPO_ROOT = path.resolve(APP_ROOT, "../..");
export const DIST_ROOT = path.join(APP_ROOT, "dist");
export const OUTPUT_ROOT = path.join(REPO_ROOT, "evals", "email", "output");
export const DEFAULT_PORT = Number(process.env.PORT ?? 4311);

export function sendJson(response, statusCode, payload) {
	response.statusCode = statusCode;
	response.setHeader("Content-Type", "application/json; charset=utf-8");
	response.end(`${JSON.stringify(payload)}\n`);
}

export async function readJsonBody(request) {
	const chunks = [];
	for await (const chunk of request) {
		chunks.push(chunk);
	}
	if (chunks.length === 0) return {};
	return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function buildRunId(date = new Date()) {
	return date.toISOString().replace(/[:.]/g, "-");
}

export function parseRunIdToIso(runId) {
	if (!runId) return null;
	return runId.replace(
		/^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2})-(\d{3}Z)$/,
		"$1:$2:$3.$4",
	);
}

export function sanitizeRunId(runId) {
	if (!/^[0-9TZ-]+$/.test(runId)) return null;
	return runId;
}
