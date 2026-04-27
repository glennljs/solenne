import { normalizeEmailAddress } from "./email_addresses";

type InboundRecursionGuardInput = {
	from?: string;
	replyTo?: string;
	headers?: Record<string, string>;
	env?: Record<string, string | undefined>;
};

function parseAddress(value: string): string | undefined {
	const trimmed = value.trim();
	const angleMatch = trimmed.match(/^(.*)<([^<>]+)>$/);
	const address = angleMatch ? angleMatch[2] : trimmed;
	const normalized = normalizeEmailAddress(address);
	return normalized.includes("@") ? normalized : undefined;
}

function getHeader(
	headers: Record<string, string> | undefined,
	name: string,
): string | undefined {
	if (!headers) return undefined;
	const lowerName = name.toLowerCase();
	for (const [key, value] of Object.entries(headers)) {
		if (key.toLowerCase() === lowerName) return value;
	}
	return undefined;
}

function configuredSolenneAddresses(env: Record<string, string | undefined>) {
	return new Set(
		[
			"noreply@solenne.life",
			"updates@solenne.life",
			"glenn@solenne.life",
			env.EMAIL_FROM,
			env.AUTH_EMAIL_FROM,
			env.INVITE_EMAIL_FROM,
			env.TRANSACTIONAL_EMAIL_FROM,
			env.UPDATES_EMAIL_FROM,
		]
			.flatMap((value) => {
				if (!value) return [];
				const parsed = parseAddress(value);
				return parsed ? [parsed] : [];
			})
			.map((value) => normalizeEmailAddress(value)),
	);
}

export function isSolenneAddress(
	value: string | undefined,
	env: Record<string, string | undefined> = process.env,
): boolean {
	if (!value) return false;
	const address = parseAddress(value);
	if (!address) return false;
	if (configuredSolenneAddresses(env).has(address)) return true;
	return address.endsWith("@solenne.life");
}

export function isSolenneOriginatedInboundEmail({
	from,
	replyTo,
	headers,
	env = process.env,
}: InboundRecursionGuardInput): boolean {
	const candidates = [
		from,
		replyTo,
		getHeader(headers, "from"),
		getHeader(headers, "reply-to"),
		getHeader(headers, "sender"),
		getHeader(headers, "return-path"),
		getHeader(headers, "x-original-sender"),
	];
	return candidates.some((candidate) => isSolenneAddress(candidate, env));
}
