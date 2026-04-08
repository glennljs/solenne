import { posthog } from "./posthog";

type LogContext = Record<string, unknown>;

const isProd = import.meta.env.PROD;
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
): unknown {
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
			name: value.name,
			message: REDACTED,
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
		const sanitized: Record<string, unknown> = {};
		for (const [key, nestedValue] of Object.entries(value)) {
			sanitized[key] = SENSITIVE_KEYS.has(key)
				? REDACTED
				: sanitizeContextValue(nestedValue, seen);
		}
		return sanitized;
	}

	return REDACTED;
}

function sanitizeContext(context?: LogContext): LogContext | undefined {
	if (!context) return undefined;
	return sanitizeContextValue(context, new WeakSet()) as LogContext;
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
			posthog.captureException(new Error(code), {
				extra: {
					code,
					context: sanitizeContext(context),
				},
			});
		}
	},
};
