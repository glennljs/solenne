"use node";

import type {
	GmailHeader,
	GmailMessage,
	GmailMessagePart,
	ParsedMessage,
} from "./types";

function decodeBase64Url(value: string): string {
	const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
	const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
	return Buffer.from(padded, "base64").toString("utf8");
}

function collectBody(
	part: GmailMessagePart | undefined,
	bucket: { text: string[]; html: string[]; attachmentCount: number },
): void {
	if (!part) return;
	const mimeType = part.mimeType?.toLowerCase();
	if (mimeType === "text/plain" && part.body?.data) {
		bucket.text.push(decodeBase64Url(part.body.data));
	}
	if (mimeType === "text/html" && part.body?.data) {
		bucket.html.push(decodeBase64Url(part.body.data));
	}
	if (
		(part.filename && part.filename.trim() !== "") ||
		part.body?.attachmentId
	) {
		bucket.attachmentCount += 1;
	}
	for (const child of part.parts ?? []) {
		collectBody(child, bucket);
	}
}

function findHeader(
	headers: GmailHeader[] | undefined,
	name: string,
): string | undefined {
	return headers?.find(
		(header) => header.name.toLowerCase() === name.toLowerCase(),
	)?.value;
}

function splitAddresses(value: string | undefined): string[] | undefined {
	if (!value) return undefined;
	const addresses = value
		.split(",")
		.map((part) => part.trim())
		.filter(Boolean);
	return addresses.length > 0 ? addresses : undefined;
}

function parseMailbox(value: string | undefined): {
	name?: string;
	address?: string;
} {
	if (!value) return {};
	const match = value.match(/^(.*)<([^>]+)>$/);
	if (match) {
		return {
			name: match[1].trim().replaceAll('"', "") || undefined,
			address: match[2].trim().toLowerCase(),
		};
	}
	return { address: value.trim().toLowerCase() };
}

function parseOffsetMinutes(value: string | undefined): number | undefined {
	if (!value) return undefined;
	if (/\b(?:UTC|GMT|Z)\b/i.test(value)) return 0;
	const match = value.match(/([+-])(\d{2}):?(\d{2})\b/);
	if (!match) return undefined;
	const sign = match[1] === "-" ? -1 : 1;
	return sign * (Number(match[2]) * 60 + Number(match[3]));
}

export function parseMessage(message: GmailMessage): ParsedMessage {
	const bucket = {
		text: [] as string[],
		html: [] as string[],
		attachmentCount: 0,
	};
	collectBody(message.payload, bucket);
	const headers = message.payload?.headers ?? [];
	const from = parseMailbox(findHeader(headers, "From"));
	const plainText = bucket.text.join("\n\n").trim();
	const htmlText = bucket.html.join("\n\n").trim();
	const normalizedText =
		plainText.length > 0 ? plainText.slice(0, 100_000) : undefined;
	const normalizedHtml =
		htmlText.length > 0 ? htmlText.slice(0, 100_000) : undefined;
	const dateHeader = findHeader(headers, "Date");
	const sentAt = dateHeader ? Date.parse(dateHeader) : NaN;
	const receivedAt = message.internalDate
		? Number(message.internalDate)
		: Date.now();
	return {
		subject: findHeader(headers, "Subject"),
		fromName: from.name,
		fromAddress: from.address,
		replyToAddress: parseMailbox(findHeader(headers, "Reply-To")).address,
		toAddresses: splitAddresses(findHeader(headers, "To")),
		ccAddresses: splitAddresses(findHeader(headers, "Cc")),
		externalMessageId: message.id,
		externalThreadId: message.threadId,
		snippet: message.snippet,
		normalizedText,
		normalizedHtml,
		contentTruncated:
			plainText.length > (normalizedText?.length ?? 0) ||
			htmlText.length > (normalizedHtml?.length ?? 0),
		hasAttachments: bucket.attachmentCount > 0,
		attachmentCount: bucket.attachmentCount,
		sentAt: Number.isFinite(sentAt) ? sentAt : undefined,
		sentAtOffsetMinutes: parseOffsetMinutes(dateHeader),
		receivedAt,
	};
}
