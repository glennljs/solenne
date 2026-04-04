import { loadEvalEnvFiles } from "./env.mjs";
import { runCli } from "./index.mjs";

await loadEvalEnvFiles();

runCli().catch((error) => {
	process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
	process.exitCode = 1;
});
