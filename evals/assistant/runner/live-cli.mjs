import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

const DEFAULT_DEPLOYMENT = "dev";
const DEFAULT_TRACE_LIMIT = 250;
const MAX_BUFFER_BYTES = 20 * 1024 * 1024;
const AGENT_MESSAGE_READ_ATTEMPTS = 4;

function sleepSync(milliseconds) {
	Atomics.wait(
		new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT)),
		0,
		0,
		milliseconds,
	);
}

function printHelp() {
	process.stdout.write(`Usage:
  pnpm eval:assistant:live -- --user-id <id> --prompt <text> [options]

Options:
  --user-id <id>              Dev user to impersonate (required)
  --prompt <text>             Prompt to send; repeat for multi-turn tests
  --thread-id <id>            Use a specific Ask thread
  --deployment <dev|local>    Convex deployment (default: dev)
  --reset-thread              Delete the selected thread before running
  --include-tool-results      Include tool outputs in the report
  --trace-limit <number>      Agent messages to inspect (default: 250)
  --json                      Print a structured JSON report
  --dry-run                   Validate arguments without calling Convex
  --help                      Show this help
`);
}

function parseArgs(argv) {
	const options = {
		deployment: DEFAULT_DEPLOYMENT,
		prompts: [],
		traceLimit: DEFAULT_TRACE_LIMIT,
	};
	const booleanFlags = new Set([
		"dry-run",
		"help",
		"include-tool-results",
		"json",
		"reset-thread",
	]);

	for (let index = 0; index < argv.length; index += 1) {
		const token = argv[index];
		if (token === "--") continue;
		if (!token.startsWith("--")) {
			throw new Error(`Unexpected argument: ${token}`);
		}
		const separatorIndex = token.indexOf("=");
		const rawKey =
			separatorIndex === -1
				? token.slice(2)
				: token.slice(2, separatorIndex);
		const inlineValue =
			separatorIndex === -1 ? undefined : token.slice(separatorIndex + 1);
		const consumesNext =
			inlineValue === undefined && !booleanFlags.has(rawKey);
		const value = inlineValue ?? (consumesNext ? argv[index + 1] : undefined);

		if (consumesNext && value === undefined) {
			throw new Error(`Missing value for --${rawKey}`);
		}

		switch (rawKey) {
			case "deployment":
				options.deployment = value;
				break;
			case "dry-run":
				options.dryRun = true;
				break;
			case "help":
				options.help = true;
				break;
			case "include-tool-results":
				options.includeToolResults = true;
				break;
			case "json":
				options.json = true;
				break;
			case "prompt":
				options.prompts.push(value);
				break;
			case "reset-thread":
				options.resetThread = true;
				break;
			case "thread-id":
				options.threadId = value;
				break;
			case "trace-limit":
				options.traceLimit = Number(value);
				break;
			case "user-id":
				options.userId = value;
				break;
			default:
				throw new Error(`Unknown option --${rawKey}`);
		}

		if (consumesNext) index += 1;
	}

	return options;
}

function validateOptions(options) {
	if (options.help) return;
	if (!["dev", "local"].includes(options.deployment)) {
		throw new Error(
			`Live assistant evals only support dev or local deployments, not "${options.deployment}".`,
		);
	}
	if (typeof options.userId !== "string" || options.userId.trim() === "") {
		throw new Error("--user-id is required");
	}
	if (options.prompts.length === 0) {
		throw new Error("Provide at least one --prompt");
	}
	for (const prompt of options.prompts) {
		if (typeof prompt !== "string" || prompt.trim() === "") {
			throw new Error("--prompt values must contain text");
		}
	}
	if (
		!Number.isSafeInteger(options.traceLimit) ||
		options.traceLimit < 1 ||
		options.traceLimit > 2_000
	) {
		throw new Error("--trace-limit must be an integer between 1 and 2000");
	}
}

function commandError(error, args) {
	const stderr =
		typeof error?.stderr === "string"
			? error.stderr.trim()
			: error?.stderr?.toString?.().trim();
	const stdout =
		typeof error?.stdout === "string"
			? error.stdout.trim()
			: error?.stdout?.toString?.().trim();
	const details = [stderr, stdout].filter(Boolean).join("\n");
	return new Error(
		`Convex command failed: pnpm ${args.join(" ")}${details ? `\n${details}` : ""}`,
		{ cause: error },
	);
}

function runConvex(options, args) {
	const commandArgs = [
		"exec",
		"convex",
		...args,
		"--deployment",
		options.deployment,
	];
	try {
		return execFileSync("pnpm", commandArgs, {
			cwd: process.cwd(),
			encoding: "utf8",
			maxBuffer: MAX_BUFFER_BYTES,
			stdio: ["ignore", "pipe", "pipe"],
		}).trim();
	} catch (error) {
		throw commandError(error, commandArgs);
	}
}

function parseJsonOutput(output, label) {
	if (output === "") return null;
	try {
		return JSON.parse(output);
	} catch (error) {
		throw new Error(`Could not parse ${label} output as JSON:\n${output}`, {
			cause: error,
		});
	}
}

function parseJsonLinesOutput(output, label) {
	if (output === "") return [];
	return output
		.split("\n")
		.filter((line) => line.trim() !== "")
		.map((line, index) => {
			try {
				return JSON.parse(line);
			} catch (error) {
				throw new Error(
					`Could not parse ${label} line ${index + 1} as JSON:\n${line}`,
					{ cause: error },
				);
			}
		});
}

function identityFor(userId) {
	return JSON.stringify({
		subject: `${userId}|ask-sol-live`,
	});
}

function runFunction(options, functionName, args) {
	const output = runConvex(options, [
		"run",
		functionName,
		JSON.stringify(args),
		"--identity",
		identityFor(options.userId),
	]);
	return parseJsonOutput(output, functionName);
}

function listAgentMessages(options) {
	let lastError;
	for (let attempt = 1; attempt <= AGENT_MESSAGE_READ_ATTEMPTS; attempt += 1) {
		try {
			const output = runConvex(options, [
				"data",
				"messages",
				"--component",
				"agent",
				"--limit",
				String(options.traceLimit),
				"--format",
				"jsonLines",
			]);
			return parseJsonLinesOutput(output, "Agent messages");
		} catch (error) {
			lastError = error;
			if (attempt < AGENT_MESSAGE_READ_ATTEMPTS) {
				sleepSync(250 * attempt);
			}
		}
	}
	throw lastError;
}

function getThread(options, threadId) {
	const threads = runFunction(options, "assistant:listThreads", {});
	const thread = threads.find((candidate) => candidate._id === threadId);
	if (!thread) {
		throw new Error(
			`Thread ${threadId} was not found for user ${options.userId}.`,
		);
	}
	return thread;
}

function ensureThread(options) {
	let threadId =
		options.threadId ??
		runFunction(options, "assistant:createThread", {});

	if (options.resetThread) {
		runFunction(options, "assistant:deleteThread", { threadId });
		threadId = runFunction(options, "assistant:createThread", {});
	}

	return getThread(options, threadId);
}

function contentParts(message) {
	const content = message?.message?.content;
	return Array.isArray(content) ? content : [];
}

function extractTurnTrace(
	messages,
	thread,
	previousMessageIds,
	includeToolResults,
) {
	const matching = messages
		.filter(
			(message) =>
				message.threadId === thread.componentThreadId &&
				!previousMessageIds.has(message._id),
		)
		.sort((left, right) => {
			const orderDelta = (left.order ?? 0) - (right.order ?? 0);
			if (orderDelta !== 0) return orderDelta;
			const stepDelta = (left.stepOrder ?? 0) - (right.stepOrder ?? 0);
			if (stepDelta !== 0) return stepDelta;
			return left._creationTime - right._creationTime;
		});

	const toolCalls = [];
	const toolResults = [];
	for (const message of matching) {
		for (const part of contentParts(message)) {
			if (part?.type === "tool-call") {
				toolCalls.push({
					toolCallId: part.toolCallId ?? null,
					name: part.toolName ?? null,
					args: part.args ?? part.input ?? null,
				});
			}
			if (includeToolResults && part?.type === "tool-result") {
				toolResults.push({
					toolCallId: part.toolCallId ?? null,
					name: part.toolName ?? null,
					output: part.output ?? null,
				});
			}
		}
	}

	return {
		toolCalls,
		...(includeToolResults ? { toolResults } : {}),
	};
}

function messageIdsForThread(messages, thread) {
	return new Set(
		messages
			.filter((message) => message.threadId === thread.componentThreadId)
			.map((message) => message._id),
	);
}

function proposalSummary(proposal) {
	return {
		id: proposal._id,
		kind: proposal.kind,
		status: proposal.status,
		targetItemId: proposal.targetItemId ?? null,
		payload: proposal.payload,
	};
}

function writeHumanReport(report) {
	process.stdout.write(
		`Ask Sol live run on ${report.deployment}; thread ${report.thread.id}\n`,
	);
	for (const [index, turn] of report.turns.entries()) {
		process.stdout.write(`\nTurn ${index + 1}\n`);
		process.stdout.write(`User: ${turn.prompt}\n`);
		if (turn.result.status === "ok") {
			process.stdout.write(`Sol: ${turn.result.message.text}\n`);
		} else {
			process.stdout.write(`Result: ${JSON.stringify(turn.result)}\n`);
		}
		if (turn.trace.toolCalls.length === 0) {
			process.stdout.write("Tools: none\n");
		} else {
			process.stdout.write("Tools:\n");
			for (const [toolIndex, tool] of turn.trace.toolCalls.entries()) {
				process.stdout.write(
					`  ${toolIndex + 1}. ${tool.name} ${JSON.stringify(tool.args)}\n`,
				);
			}
		}
		if (turn.trace.toolResults) {
			process.stdout.write(
				`Tool results: ${JSON.stringify(turn.trace.toolResults, null, 2)}\n`,
			);
		}
		if (turn.pendingProposals.length > 0) {
			process.stdout.write(
				`Pending proposals: ${JSON.stringify(turn.pendingProposals, null, 2)}\n`,
			);
		}
	}
}

async function run() {
	const options = parseArgs(process.argv.slice(2));
	validateOptions(options);

	if (options.help) {
		printHelp();
		return;
	}

	if (options.dryRun) {
		process.stdout.write(
			`${JSON.stringify(
				{
					deployment: options.deployment,
					promptCount: options.prompts.length,
					resetThread: options.resetThread === true,
					threadId: options.threadId ?? null,
					userId: options.userId,
				},
				null,
				2,
			)}\n`,
		);
		return;
	}

	const thread = ensureThread(options);
	const report = {
		deployment: options.deployment,
		thread: {
			id: thread._id,
			componentThreadId: thread.componentThreadId,
			householdId: thread.householdId,
			title: thread.title,
		},
		turns: [],
	};

	for (const prompt of options.prompts) {
		const previousMessageIds = messageIdsForThread(
			listAgentMessages(options),
			thread,
		);
		const requestId = `ask-sol-live:${randomUUID()}`;
		const result = runFunction(options, "assistant:sendMessage", {
			threadId: thread._id,
			text: prompt,
			requestId,
		});
		const messages = listAgentMessages(options);
		const trace = extractTurnTrace(
			messages,
			thread,
			previousMessageIds,
			options.includeToolResults === true,
		);
		report.turns.push({
			prompt,
			requestId,
			result,
			trace,
			pendingProposals:
				result.status === "ok" || result.status === "capped"
					? result.pendingProposals.map(proposalSummary)
					: [],
		});
	}

	if (options.json) {
		process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
		return;
	}
	writeHumanReport(report);
}

run().catch((error) => {
	process.stderr.write(
		`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`,
	);
	process.exitCode = 1;
});
