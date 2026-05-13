export type GmailVerification = {
	messageId: string;
	receivedAt: number;
	subject?: string;
	fromAddress?: string;
	status?: "link" | "code" | "emailOnly";
	confirmationUrl?: string;
	confirmationCode?: string;
} | null;

export type VerificationState =
	| "pending"
	| "waiting"
	| "email-received"
	| "verified"
	| "error";

export type VerificationProgress = "idle" | "checking" | "verified" | "error";

export type FilterState = "not-started" | "in-progress" | "done";
