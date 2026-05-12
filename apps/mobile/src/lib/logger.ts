import { captureException } from "@/lib/posthog";

type LogContext = Record<string, unknown>;
type SanitizedLogContext = Record<string, JsonValue>;
type JsonValue =
	| string
	| number
	| boolean
	| null
	| JsonValue[]
	| { [key: string]: JsonValue };

const isProd = !__DEV__;
const REDACTED = "[redacted]";
const SENSITIVE_KEYS = new Set([
	"error",
	"errorMessage",
	"errorStack",
	"message",
	"stack",
	"componentStack",
]);

function toErrorCode(message: string): string {
	const normalized = message
		.trim()
		.toUpperCase()
		.replace(/[^A-Z0-9]+/g, "_")
		.replace(/^_+|_+$/g, "");

	return normalized.length > 0 ? normalized : "UNSPECIFIED_ERROR";
}

function sanitizeContextValue(
	value: unknown,
	seen: WeakSet<object>,
): JsonValue {
	if (
		value === null ||
		typeof value === "string" ||
		typeof value === "number" ||
		typeof value === "boolean"
	) {
		return value;
	}

	if (typeof value === "bigint") {
		return value.toString();
	}

	if (typeof value === "undefined" || typeof value === "function") {
		return REDACTED;
	}

	if (value instanceof Error) {
		return {
			message: REDACTED,
			name: value.name,
		};
	}

	if (Array.isArray(value)) {
		return value.map((item) => sanitizeContextValue(item, seen));
	}

	if (typeof value === "object") {
		if (seen.has(value)) {
			return REDACTED;
		}

		seen.add(value);
		const sanitized: SanitizedLogContext = {};
		for (const [key, nestedValue] of Object.entries(value)) {
			sanitized[key] = SENSITIVE_KEYS.has(key)
				? REDACTED
				: sanitizeContextValue(nestedValue, seen);
		}
		return sanitized;
	}

	return REDACTED;
}

function sanitizeContext(
	context?: LogContext,
): SanitizedLogContext | undefined {
	if (!context) return undefined;
	return sanitizeContextValue(context, new WeakSet()) as SanitizedLogContext;
}

export const log = {
	debug(message: string, context?: LogContext): void {
		if (!isProd) {
			console.debug(`[DEBUG] ${message}`, context);
		}
	},
	info(message: string, context?: LogContext): void {
		console.info(`[INFO] ${message}`, context);
	},
	warn(message: string, context?: LogContext): void {
		console.warn(`[WARN] ${message}`, context);
	},
	error(message: string, context?: LogContext): void {
		console.error(`[ERROR] ${message}`, context);
		if (isProd) {
			const code = toErrorCode(message);
			captureException(new Error(code), {
				extra: {
					code,
					context: sanitizeContext(context) ?? null,
				},
			});
		}
	},
};
