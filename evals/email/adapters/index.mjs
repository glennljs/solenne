import { createOpenRouterAdapter } from "./openrouter.mjs";

export function createAdapter(options = {}) {
	const provider = options.provider ?? process.env.EMAIL_EVAL_PROVIDER ?? "openrouter";
	if (provider === "openrouter") {
		return createOpenRouterAdapter(options);
	}
	throw new Error(`Unsupported email eval provider: ${provider}`);
}

