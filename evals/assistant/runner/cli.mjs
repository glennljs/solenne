import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getAssistantEvalCases } from "../cases/index.mjs";

function parseArgs(argv) {
	const options = {};
	const booleanFlags = new Set(["dry-run"]);
	for (let index = 0; index < argv.length; index += 1) {
		const token = argv[index];
		if (!token.startsWith("--")) continue;
		const [rawKey, inlineValue] = token.slice(2).split("=");
		const consumesNext = inlineValue === undefined && !booleanFlags.has(rawKey);
		const value = inlineValue ?? (consumesNext ? argv[index + 1] : undefined);
		switch (rawKey) {
			case "dry-run":
				options.dryRun = true;
				break;
			case "case-ids":
				options.caseIds = value
					.split(",")
					.map((id) => id.trim())
					.filter(Boolean);
				break;
			case "output-dir":
				options.outputDir = value;
				break;
			default:
				throw new Error(`Unknown option --${rawKey}`);
		}
		if (consumesNext) index += 1;
	}
	return options;
}

function selectCases(cases, { caseIds = [] } = {}) {
	if (caseIds.length === 0) return [...cases];
	const wanted = new Set(caseIds);
	return cases.filter((testCase) => wanted.has(testCase.id));
}

function getDefaultOutputDir() {
	const stamp = new Date().toISOString().replace(/[:.]/g, "-");
	return path.join(process.cwd(), "evals", "assistant", "output", stamp);
}

async function run() {
	const options = parseArgs(process.argv.slice(2));
	const cases = selectCases(getAssistantEvalCases(), options);
	if (options.dryRun) {
		process.stdout.write(`Validated ${cases.length} assistant eval cases.\n`);
		return;
	}

	const outputDir = options.outputDir ?? getDefaultOutputDir();
	await mkdir(outputDir, { recursive: true });
	await writeFile(
		path.join(outputDir, "cases.json"),
		`${JSON.stringify(cases, null, 2)}\n`,
	);
	process.stdout.write(
		`Wrote ${cases.length} assistant tool-call eval cases to ${outputDir}\n`,
	);
}

run().catch((error) => {
	process.stderr.write(
		`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`,
	);
	process.exitCode = 1;
});
