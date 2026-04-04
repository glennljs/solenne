import { readFile } from "node:fs/promises";
import path from "node:path";

function parseEnvFile(contents) {
	const entries = {};
	for (const rawLine of contents.split(/\r?\n/)) {
		const line = rawLine.trim();
		if (!line || line.startsWith("#")) continue;

		const separatorIndex = line.indexOf("=");
		if (separatorIndex <= 0) continue;

		const key = line.slice(0, separatorIndex).trim();
		let value = line.slice(separatorIndex + 1).trim();

		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}

		entries[key] = value;
	}
	return entries;
}

async function readEnvFile(filePath) {
	try {
		return await readFile(filePath, "utf8");
	} catch (error) {
		if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
			return null;
		}
		throw error;
	}
}

export async function loadEvalEnvFiles(cwd = process.cwd()) {
	const envPaths = [path.join(cwd, ".env"), path.join(cwd, ".env.local")];

	for (const envPath of envPaths) {
		const contents = await readEnvFile(envPath);
		if (!contents) continue;

		const entries = parseEnvFile(contents);
		for (const [key, value] of Object.entries(entries)) {
			if (process.env[key] === undefined) {
				process.env[key] = value;
			}
		}
	}
}
