import { normalizeEmailAddress } from "./email_addresses";

type InboundRecursionGuardInput = {
	from?: string;
	replyTo?: string;
	headers?: Record<string, string>;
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

export function isSolenneAddress(value: string | undefined): boolean {
	if (!value) return false;
	const address = parseAddress(value);
	if (!address) return false;
	return address.endsWith("@solenne.life");
}

export function isSolenneOriginatedInboundEmail({
	from,
	replyTo,
	headers,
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
	return candidates.some((candidate) => isSolenneAddress(candidate));
}
