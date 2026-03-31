import { posthog } from "./posthog";

type LogContext = Record<string, unknown>;

const isProd = import.meta.env.PROD;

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
			posthog.captureException(new Error(message), { extra: context });
		}
	},
};
