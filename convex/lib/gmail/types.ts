export type GoogleTokenResponse = {
	access_token: string;
	expires_in: number;
	refresh_token?: string;
	token_type: string;
	scope: string;
};

export type GmailProfile = {
	emailAddress: string;
	historyId?: string;
};

export type GmailListMessagesResponse = {
	messages?: Array<{ id: string }>;
	nextPageToken?: string;
};

export type GmailHistoryResponse = {
	history?: Array<{
		id?: string;
		messagesAdded?: Array<{ message?: { id?: string } }>;
	}>;
	historyId?: string;
	nextPageToken?: string;
};

export type GmailHeader = {
	name: string;
	value: string;
};

export type GmailMessagePart = {
	mimeType?: string;
	filename?: string;
	headers?: GmailHeader[];
	body?: {
		attachmentId?: string;
		data?: string;
		size?: number;
	};
	parts?: GmailMessagePart[];
};

export type GmailMessage = {
	id: string;
	threadId?: string;
	snippet?: string;
	internalDate?: string;
	payload?: GmailMessagePart;
};

export type ParsedMessage = {
	subject?: string;
	fromName?: string;
	fromAddress?: string;
	replyToAddress?: string;
	toAddresses?: string[];
	ccAddresses?: string[];
	externalMessageId: string;
	externalThreadId?: string;
	snippet?: string;
	normalizedText?: string;
	normalizedHtml?: string;
	contentTruncated: boolean;
	hasAttachments: boolean;
	attachmentCount: number;
	sentAt?: number;
	sentAtOffsetMinutes?: number;
	receivedAt: number;
};
