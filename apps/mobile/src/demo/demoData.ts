import type { TypeBadgeItemType } from "@/design/primitives";

export type DemoUser = {
	_id: string;
	email: string;
	name: string;
	onboardingCompletedAt: number;
};

export type DemoHousehold = {
	_id: string;
	name: string;
	timezone: string;
};

export type DemoMember = {
	_id: string;
	role: "owner" | "member";
	status: "active" | "inactive";
	userEmail: string;
	userName: string;
};

export type DemoSource = {
	_id: string;
	forwardingAddress: string;
	kind: "forwardingEmail" | "outlook" | "manual";
	label: string;
	lastReceivedAt: number;
	status: "active" | "paused" | "error";
};

export type DemoMessage = {
	_id: string;
	attachmentCount: number;
	contentTruncated: boolean;
	fromAddress: string;
	fromName: string;
	hasAttachments: boolean;
	normalizedText: string;
	receivedAt: number;
	snippet: string;
	status: "received" | "processed" | "needsReview" | "archived" | "error";
	subject: string;
};

export type DemoCandidate = {
	_id: string;
	confidenceScore: number;
	dueAt?: number;
	evidenceText: string;
	itemType: TypeBadgeItemType;
	messageId: string;
	requiresReview: boolean;
	status: "pendingReview" | "promoted" | "dismissed";
	summary: string;
	title: string;
};

export type DemoItem = {
	_id: string;
	allDay?: boolean;
	dueAt?: number;
	endAt?: number;
	location?: string;
	ownerUserId?: string;
	primaryDateAt?: number;
	startAt?: number;
	status: "new" | "active" | "waiting" | "done" | "dismissed";
	summary: string;
	title: string;
	type: TypeBadgeItemType;
};

export type DemoInvite = {
	_id: string;
	email: string;
	expiresAt: number;
	status: "pending" | "accepted" | "expired" | "revoked";
};

export type DemoNotificationPrefs = {
	assignmentAlertEnabled: boolean;
	digestEnabled: boolean;
	dueSoonEnabled: boolean;
	emailEnabled: boolean;
	ingestionReceiptEnabled: boolean;
	pushEnabled: boolean;
};

const now = new Date("2026-05-01T09:00:00+08:00").getTime();
const day = 24 * 60 * 60 * 1000;

export const demoUser: DemoUser = {
	_id: "users:olivia",
	email: "olivia@riverbend.test",
	name: "Olivia Lee",
	onboardingCompletedAt: now - 20 * day,
};

export const demoHousehold: DemoHousehold = {
	_id: "households:riverbend",
	name: "Riverbend House",
	timezone: "Asia/Singapore",
};

export const demoMembers: DemoMember[] = [
	{
		_id: "householdMembers:olivia",
		role: "owner",
		status: "active",
		userEmail: "olivia@riverbend.test",
		userName: "Olivia Lee",
	},
	{
		_id: "householdMembers:marcus",
		role: "member",
		status: "active",
		userEmail: "marcus@riverbend.test",
		userName: "Marcus Tan",
	},
];

export const demoSource: DemoSource = {
	_id: "sources:forwarding",
	forwardingAddress: "riverbend-4f2@inbound.solenne.app",
	kind: "forwardingEmail",
	label: "Household forwarding",
	lastReceivedAt: now - 2 * 60 * 60 * 1000,
	status: "active",
};

export const demoMessages: DemoMessage[] = [
	{
		_id: "messages:school-form",
		attachmentCount: 1,
		contentTruncated: false,
		fromAddress: "admin@northview.edu",
		fromName: "Northview School",
		hasAttachments: true,
		normalizedText:
			"Reminder that the camp permission form is due Monday. Please submit the signed PDF before 5 PM.",
		receivedAt: now - 2 * 60 * 60 * 1000,
		snippet: "Camp permission form is due Monday before 5 PM.",
		status: "needsReview",
		subject: "Camp permission form deadline",
	},
	{
		_id: "messages:dentist",
		attachmentCount: 0,
		contentTruncated: false,
		fromAddress: "frontdesk@orcharddental.test",
		fromName: "Orchard Dental",
		hasAttachments: false,
		normalizedText:
			"Your family cleaning appointments are confirmed for Tuesday, 5 May at 3:30 PM.",
		receivedAt: now - 7 * 60 * 60 * 1000,
		snippet: "Family cleaning appointments confirmed for Tuesday at 3:30 PM.",
		status: "processed",
		subject: "Appointment confirmation",
	},
	{
		_id: "messages:groceries",
		attachmentCount: 0,
		contentTruncated: false,
		fromAddress: "orders@urbanmarket.test",
		fromName: "Urban Market",
		hasAttachments: false,
		normalizedText:
			"Your grocery pickup window is Friday from 6 PM to 7 PM at the River Valley location.",
		receivedAt: now - day,
		snippet: "Pickup window is Friday from 6 PM to 7 PM.",
		status: "processed",
		subject: "Pickup window confirmed",
	},
];

export const demoCandidates: DemoCandidate[] = [
	{
		_id: "extractionCandidates:school-form",
		confidenceScore: 0.92,
		dueAt: now + 3 * day + 17 * 60 * 60 * 1000,
		evidenceText: "the camp permission form is due Monday",
		itemType: "form",
		messageId: "messages:school-form",
		requiresReview: true,
		status: "pendingReview",
		summary: "Submit signed camp permission form before the Monday deadline.",
		title: "Submit camp permission form",
	},
	{
		_id: "extractionCandidates:team-potluck",
		confidenceScore: 0.86,
		dueAt: now + 5 * day,
		evidenceText: "please bring dessert for the Friday potluck",
		itemType: "bring",
		messageId: "messages:school-form",
		requiresReview: true,
		status: "pendingReview",
		summary: "Bring dessert to the class potluck.",
		title: "Bring dessert for class potluck",
	},
];

export const demoItems: DemoItem[] = [
	{
		_id: "items:water-bill",
		dueAt: now - day,
		ownerUserId: "users:olivia",
		primaryDateAt: now - day,
		status: "active",
		summary: "Pay the utility invoice from the forwarded bill reminder.",
		title: "Pay water bill",
		type: "payment",
	},
	{
		_id: "items:dental",
		endAt: now + 4 * day + 16 * 60 * 60 * 1000,
		location: "Orchard Dental",
		ownerUserId: "users:marcus",
		primaryDateAt: now + 4 * day + 15.5 * 60 * 60 * 1000,
		startAt: now + 4 * day + 15.5 * 60 * 60 * 1000,
		status: "active",
		summary: "Family cleaning appointments.",
		title: "Dental cleaning",
		type: "event",
	},
	{
		_id: "items:groceries",
		endAt: now + day + 19 * 60 * 60 * 1000,
		location: "Urban Market River Valley",
		ownerUserId: "users:olivia",
		primaryDateAt: now + day + 18 * 60 * 60 * 1000,
		startAt: now + day + 18 * 60 * 60 * 1000,
		status: "active",
		summary: "Pickup window for the weekly grocery order.",
		title: "Pick up grocery order",
		type: "pickup",
	},
	{
		_id: "items:uniform",
		ownerUserId: "users:olivia",
		status: "active",
		summary: "Check sizes and order the replacement school polo.",
		title: "Order replacement school uniform",
		type: "task",
	},
	{
		_id: "items:passport",
		dueAt: now + 10 * day,
		ownerUserId: "users:marcus",
		primaryDateAt: now + 10 * day,
		status: "waiting",
		summary: "Waiting for the updated passport scan from the travel agent.",
		title: "Send passport scan",
		type: "task",
	},
	{
		_id: "items:soccer",
		allDay: true,
		ownerUserId: "users:olivia",
		primaryDateAt: now + 7 * day,
		startAt: now + 7 * day,
		status: "active",
		summary: "Registration closes next week.",
		title: "Register for soccer season",
		type: "deadline",
	},
];

export const demoInvites: DemoInvite[] = [
	{
		_id: "invites:grandma",
		email: "mei@example.test",
		expiresAt: now + 5 * day,
		status: "pending",
	},
];

export const demoNotificationPrefs: DemoNotificationPrefs = {
	assignmentAlertEnabled: true,
	digestEnabled: true,
	dueSoonEnabled: true,
	emailEnabled: true,
	ingestionReceiptEnabled: false,
	pushEnabled: false,
};
