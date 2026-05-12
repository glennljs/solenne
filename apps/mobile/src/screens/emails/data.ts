import {
	type DemoCandidate,
	type DemoMessage,
	demoCandidates,
	demoMessages,
} from "@/demo/demoData";

export type CandidateView = DemoCandidate & {
	confidencePct: number;
};

export type MessageView = DemoMessage & {
	dateLabel: string;
	candidates: CandidateView[];
	pendingCount: number;
	promotedCount: number;
	dismissedCount: number;
	toAddresses: string[];
	attachmentNames: string[];
};

const NOW = new Date("2026-05-01T09:00:00+08:00").getTime();
const DAY = 24 * 60 * 60 * 1000;

const extraMessages: DemoMessage[] = [
	{
		_id: "messages:utility-bill",
		attachmentCount: 1,
		contentTruncated: false,
		fromAddress: "billing@cityutilities.test",
		fromName: "City Utilities",
		hasAttachments: true,
		normalizedText:
			"Your April utility statement is ready. Total due is $186.40 by May 12. Autopay is not enabled on this account.",
		receivedAt: NOW - DAY - 3 * 60 * 60 * 1000,
		snippet:
			"Hi there, your April statement is ready — total $186.40 due May 12.",
		status: "needsReview",
		subject: "Your April utility statement",
	},
	{
		_id: "messages:swim-meet",
		attachmentCount: 0,
		contentTruncated: false,
		fromAddress: "coach.lin@aquaticsclub.test",
		fromName: "Coach Lin",
		hasAttachments: false,
		normalizedText:
			"Quick reminder that the regional meet is on Saturday at 8 AM at Riverside Pool. Please RSVP by Wednesday and bring two towels and a packed lunch.",
		receivedAt: NOW - 2 * DAY,
		snippet:
			"Quick reminder — regional meet Saturday 8 AM, please RSVP by Wednesday.",
		status: "processed",
		subject: "Saturday meet — please RSVP",
	},
	{
		_id: "messages:newsletter",
		attachmentCount: 0,
		contentTruncated: false,
		fromAddress: "hello@neighborhood.test",
		fromName: "Neighborhood Weekly",
		hasAttachments: false,
		normalizedText:
			"This week in the neighborhood: spring market on Sunday, library hours change, and a reminder that street sweeping resumes Tuesday.",
		receivedAt: NOW - 3 * DAY,
		snippet:
			"This week: spring market Sunday, library hours change, sweeping Tuesday.",
		status: "processed",
		subject: "Neighborhood Weekly — May 1",
	},
];

const extraCandidates: DemoCandidate[] = [
	{
		_id: "extractionCandidates:utility-pay",
		confidenceScore: 0.94,
		dueAt: NOW + 11 * DAY,
		evidenceText: "Total due is $186.40 by May 12",
		itemType: "payment",
		messageId: "messages:utility-bill",
		requiresReview: true,
		status: "pendingReview",
		summary: "Pay April utility statement of $186.40 before May 12.",
		title: "Pay utility bill — $186.40",
	},
	{
		_id: "extractionCandidates:swim-rsvp",
		confidenceScore: 0.88,
		dueAt: NOW + 2 * DAY,
		evidenceText: "Please RSVP by Wednesday",
		itemType: "deadline",
		messageId: "messages:swim-meet",
		requiresReview: false,
		status: "promoted",
		summary: "RSVP to Coach Lin for Saturday's regional meet.",
		title: "RSVP swim meet",
	},
	{
		_id: "extractionCandidates:swim-bring",
		confidenceScore: 0.82,
		dueAt: NOW + 5 * DAY,
		evidenceText: "bring two towels and a packed lunch",
		itemType: "bring",
		messageId: "messages:swim-meet",
		requiresReview: false,
		status: "promoted",
		summary: "Pack two towels and a lunch for Saturday's meet.",
		title: "Pack towels & lunch for meet",
	},
	{
		_id: "extractionCandidates:swim-event",
		confidenceScore: 0.74,
		evidenceText: "regional meet is on Saturday at 8 AM at Riverside Pool",
		itemType: "event",
		messageId: "messages:swim-meet",
		requiresReview: true,
		status: "dismissed",
		summary: "Regional swim meet at Riverside Pool, Saturday 8 AM.",
		title: "Regional swim meet",
	},
];

const allMessages: DemoMessage[] = [...demoMessages, ...extraMessages];
const allCandidates: DemoCandidate[] = [...demoCandidates, ...extraCandidates];

const ATTACHMENT_NAMES_BY_MESSAGE: Record<string, string[]> = {
	"messages:school-form": ["camp-permission.pdf"],
	"messages:utility-bill": ["statement-april.pdf"],
};

const TO_ADDRESSES_BY_MESSAGE: Record<string, string[]> = {
	"messages:school-form": ["riverbend-4f2@inbound.solenne.app"],
	"messages:utility-bill": ["riverbend-4f2@inbound.solenne.app"],
	"messages:dentist": ["riverbend-4f2@inbound.solenne.app"],
	"messages:groceries": ["riverbend-4f2@inbound.solenne.app"],
	"messages:swim-meet": ["riverbend-4f2@inbound.solenne.app"],
	"messages:newsletter": ["riverbend-4f2@inbound.solenne.app"],
};

const formatShortDate = (timestamp: number) =>
	new Date(timestamp).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
	});

const buildView = (message: DemoMessage): MessageView => {
	const candidates = allCandidates
		.filter((candidate) => candidate.messageId === message._id)
		.map<CandidateView>((candidate) => ({
			...candidate,
			confidencePct: Math.round(candidate.confidenceScore * 100),
		}));
	let pendingCount = 0;
	let promotedCount = 0;
	let dismissedCount = 0;
	for (const candidate of candidates) {
		if (candidate.status === "pendingReview") pendingCount += 1;
		else if (candidate.status === "promoted") promotedCount += 1;
		else dismissedCount += 1;
	}
	return {
		...message,
		dateLabel: formatShortDate(message.receivedAt),
		candidates,
		pendingCount,
		promotedCount,
		dismissedCount,
		toAddresses: TO_ADDRESSES_BY_MESSAGE[message._id] ?? [],
		attachmentNames: ATTACHMENT_NAMES_BY_MESSAGE[message._id] ?? [],
	};
};

export const messageViews: MessageView[] = allMessages
	.map(buildView)
	.sort((a, b) => b.receivedAt - a.receivedAt);

export const findMessageView = (id: string): MessageView | undefined =>
	messageViews.find((message) => message._id === id);

export const formatFullDate = (timestamp: number) =>
	new Date(timestamp).toLocaleString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
