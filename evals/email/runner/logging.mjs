function stringifyValue(value) {
	if (value === undefined) return "undefined";
	if (value === null) return "null";
	if (typeof value === "string") return value;
	try {
		return JSON.stringify(value);
	} catch {
		return String(value);
	}
}

export function createRunLogger({
	verbose = false,
	logPrompt = false,
	logRawText = false,
} = {}) {
	const lines = [];

	function emit(level, message, context = undefined) {
		const prefix = `[${new Date().toISOString()}] [${level}]`;
		const body =
			context === undefined
				? `${prefix} ${message}`
				: `${prefix} ${message} ${stringifyValue(context)}`;
		lines.push(body);
		if (verbose) {
			process.stdout.write(`${body}\n`);
		}
	}

	return {
		verbose,
		logPrompt,
		logRawText,
		lines,
		debug(message, context) {
			emit("DEBUG", message, context);
		},
		info(message, context) {
			emit("INFO", message, context);
		},
		warn(message, context) {
			emit("WARN", message, context);
		},
		error(message, context) {
			emit("ERROR", message, context);
		},
		toString() {
			return lines.join("\n");
		},
	};
}
