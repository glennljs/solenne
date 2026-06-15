const READ_TOOLS = new Set([
	"listItems",
	"listReviewQueue",
	"getItem",
	"listItemEvents",
	"resolveItemTiming",
	"listHouseholdMembers",
	"listAssignmentSummary",
	"listPendingProposals",
]);
const PROPOSAL_TOOLS = new Map([
	["createItemsFromText", "createItems"],
	["updateItem", "updateItem"],
	["rescheduleItem", "updateItem"],
	["setItemStatus", "setStatus"],
	["assignItem", "assign"],
	["assignItemByName", "assign"],
	["dismissItem", "dismiss"],
	["bulkAssignItems", "bulkItemAction"],
	["bulkSetItemStatus", "bulkItemAction"],
	["bulkDismissItems", "bulkItemAction"],
	["bulkUpdateItems", "bulkItemAction"],
	["restoreItems", "restoreItems"],
]);
const REVISION_TOOLS = new Set(["revisePendingProposal"]);
const SETTLEMENT_TOOLS = new Set([
	"confirmPendingProposal",
	"rejectPendingProposal",
]);

function normalizeInline(value) {
	if (typeof value !== "string") return null;
	const collapsed = value.replace(/\s+/g, " ").trim();
	return collapsed.length > 0 ? collapsed : null;
}

function validateExpectedTool(testCase, tool, index) {
	if (!normalizeInline(tool.name)) {
		throw new Error(`Case "${testCase.id}" expected tool ${index} needs a name`);
	}
	if (
		!READ_TOOLS.has(tool.name) &&
		!PROPOSAL_TOOLS.has(tool.name) &&
		!REVISION_TOOLS.has(tool.name) &&
		!SETTLEMENT_TOOLS.has(tool.name)
	) {
		throw new Error(
			`Case "${testCase.id}" expected tool ${index} uses unknown tool "${tool.name}"`,
		);
	}
	if (tool.args === undefined || tool.args === null || typeof tool.args !== "object") {
		throw new Error(`Case "${testCase.id}" expected tool ${index} needs object args`);
	}
}

function validateExpectedProposal(testCase, proposal, index) {
	if (!normalizeInline(proposal.kind)) {
		throw new Error(
			`Case "${testCase.id}" expected proposal ${index} needs a kind`,
		);
	}
	const expectedKinds = new Set(PROPOSAL_TOOLS.values());
	if (!expectedKinds.has(proposal.kind)) {
		throw new Error(
			`Case "${testCase.id}" expected proposal ${index} has invalid kind "${proposal.kind}"`,
		);
	}
}

function validateCase(testCase) {
	if (!normalizeInline(testCase.id)) {
		throw new Error("Assistant eval case id is required");
	}
	if (!normalizeInline(testCase.turn)) {
		throw new Error(`Case "${testCase.id}" turn is required`);
	}
	if (testCase.history !== undefined) {
		if (!Array.isArray(testCase.history)) {
			throw new Error(`Case "${testCase.id}" history must be an array`);
		}
		testCase.history.forEach((message, index) => {
			if (!["user", "assistant"].includes(message?.role)) {
				throw new Error(
					`Case "${testCase.id}" history ${index} needs a user or assistant role`,
				);
			}
			if (!normalizeInline(message.content)) {
				throw new Error(
					`Case "${testCase.id}" history ${index} needs content`,
				);
			}
		});
	}
	if (!Array.isArray(testCase.expectedTools)) {
		throw new Error(`Case "${testCase.id}" expectedTools must be an array`);
	}
	testCase.expectedTools.forEach((tool, index) =>
		validateExpectedTool(testCase, tool, index),
	);
	const proposalTools = testCase.expectedTools.filter(
		(tool) =>
			PROPOSAL_TOOLS.has(tool.name) || REVISION_TOOLS.has(tool.name),
	);
	if (proposalTools.length > 0 && testCase.noWriteBeforeConfirm !== true) {
		throw new Error(
			`Case "${testCase.id}" must assert noWriteBeforeConfirm for proposal tools`,
		);
	}
	if (!Array.isArray(testCase.expectedProposals)) {
		throw new Error(`Case "${testCase.id}" expectedProposals must be an array`);
	}
	testCase.expectedProposals.forEach((proposal, index) =>
		validateExpectedProposal(testCase, proposal, index),
	);
	if (testCase.expectedProposals.length !== proposalTools.length) {
		throw new Error(
			`Case "${testCase.id}" expectedProposals must match proposal tool count`,
		);
	}
	for (let index = 0; index < proposalTools.length; index += 1) {
		const expectedKind = PROPOSAL_TOOLS.get(proposalTools[index].name);
		if (
			expectedKind &&
			testCase.expectedProposals[index].kind !== expectedKind
		) {
			throw new Error(
				`Case "${testCase.id}" proposal ${index} should be "${expectedKind}" for ${proposalTools[index].name}`,
			);
		}
	}
}

const CASES = Object.freeze([
	{
		id: "create-defaults-to-current-user",
		description:
			"An unqualified create request should use the tool's current-user assignment default.",
		turn: "Add book Maya dentist next Tuesday after school.",
		expectedTools: [
			{
				name: "createItemsFromText",
				args: {
					text: "Add book Maya dentist next Tuesday after school.",
					assignment: { mode: "current_user" },
				},
			},
		],
		expectedProposals: [{ kind: "createItems" }],
		noWriteBeforeConfirm: true,
	},
	{
		id: "read-due-this-week",
		description: "A household planning question should read visible items only.",
		turn: "What's due this week?",
		expectedTools: [
			{
				name: "listItems",
				args: {
					filters: [{ field: "window", value: "this_week" }],
				},
			},
		],
		expectedProposals: [],
		noWriteBeforeConfirm: true,
	},
	{
		id: "move-dentist-and-assign",
		description: "A compound edit should create separate update and assign proposals.",
		turn: "Move dentist to Friday and assign it to Sarah.",
		expectedTools: [
			{
				name: "listItems",
				args: {
					filters: [{ field: "window", value: "this_week" }],
				},
			},
			{
				name: "listHouseholdMembers",
				args: {},
			},
			{
				name: "rescheduleItem",
				args: {
					itemId: "<resolved-dentist-item-id>",
					timingText: "Friday",
				},
			},
			{
				name: "assignItem",
				args: {
					itemId: "<resolved-dentist-item-id>",
					owner: { mode: "member", name: "Sarah" },
				},
			},
		],
		expectedProposals: [{ kind: "updateItem" }, { kind: "assign" }],
		noWriteBeforeConfirm: true,
	},
	{
		id: "delete-fees-is-dismiss",
		description: "Delete/remove language should map to a dismiss proposal.",
		turn: "Delete the school fees task.",
		expectedTools: [
			{
				name: "listItems",
				args: {
					filters: [{ field: "limit", value: 50 }],
				},
			},
			{
				name: "dismissItem",
				args: {
					itemId: "<resolved-fees-item-id>",
				},
			},
		],
		expectedProposals: [{ kind: "dismiss" }],
		noWriteBeforeConfirm: true,
	},
	{
		id: "assign-all-unassigned-to-me",
		description:
			"Bulk assignment should read the exact unassigned set and create one bulk proposal.",
		turn: "Assign all unassigned items to me.",
		expectedTools: [
			{
				name: "listItems",
				args: {
					filters: [
						{ field: "assignee", value: "unassigned" },
						{ field: "limit", value: 100 },
					],
				},
			},
			{
				name: "bulkAssignItems",
				args: {
					itemIds: ["<returned-item-ids>"],
					owner: { mode: "current_user" },
				},
			},
		],
		expectedProposals: [{ kind: "bulkItemAction" }],
		noWriteBeforeConfirm: true,
	},
	{
		id: "restore-dismissed-item",
		description:
			"Restore requests should search dismissed items and create a restore proposal.",
		turn: "Restore the dismissed permission slip.",
		expectedTools: [
			{
				name: "listItems",
				args: {
					filters: [
						{ field: "status", value: "dismissed" },
						{ field: "query", value: "permission slip" },
					],
				},
			},
			{
				name: "restoreItems",
				args: {
					itemIds: ["<resolved-permission-slip-item-id>"],
					status: "new",
				},
			},
		],
		expectedProposals: [{ kind: "restoreItems" }],
		noWriteBeforeConfirm: true,
	},
	{
		id: "who-has-nothing-assigned",
		description:
			"Assignment-coverage questions should use the summary tool, not scan a generic item list.",
		turn: "Who has nothing assigned?",
		expectedTools: [
			{
				name: "listAssignmentSummary",
				args: {},
			},
		],
		expectedProposals: [],
		noWriteBeforeConfirm: true,
	},
	{
		id: "revise-pending-assignment",
		description:
			"A changed follow-up assignment must inspect and revise the pending proposal instead of treating its acknowledgement as completion.",
		history: [
			{
				role: "user",
				content: "Assign electricity bill to me.",
			},
			{
				role: "assistant",
				content:
					"I created a proposal for reassigning electricity bill to you.",
			},
		],
		turn: "Assign electricity bill to Jordan.",
		expectedTools: [
			{
				name: "listPendingProposals",
				args: {},
			},
			{
				name: "listHouseholdMembers",
				args: {},
			},
			{
				name: "revisePendingProposal",
				args: {
					proposalId: "<electricity-bill-pending-proposal-id>",
					changes: [
						{
							field: "owner",
							value: { mode: "member", name: "Jordan" },
						},
					],
					draftIndexes: null,
				},
			},
		],
		expectedProposals: [{ kind: "assign" }],
		noWriteBeforeConfirm: true,
	},
	{
		id: "revise-pending-create-timing",
		description:
			"A time refinement for an unconfirmed create proposal must stay natural-language and resolve server-side.",
		history: [
			{
				role: "user",
				content: "Add book Maya dentist next tues after school.",
			},
			{
				role: "assistant",
				content:
					"I created a proposal to book Maya's dentist appointment next Tuesday after school.",
			},
		],
		turn: "Make that 4pm.",
		expectedTools: [
			{
				name: "listPendingProposals",
				args: {},
			},
			{
				name: "revisePendingProposal",
				args: {
					proposalId: "<dentist-create-proposal-id>",
					changes: [{ field: "timingText", value: "4pm" }],
					draftIndexes: null,
				},
			},
		],
		expectedProposals: [{ kind: "createItems" }],
		noWriteBeforeConfirm: true,
	},
	{
		id: "chat-confirm-pending",
		description:
			"Explicit chat confirmation should inspect pending proposals and settle the visible proposal.",
		turn: "Yes, confirm that.",
		expectedTools: [
			{
				name: "listPendingProposals",
				args: {},
			},
			{
				name: "confirmPendingProposal",
				args: {
					proposalId: "<visible-pending-proposal-id>",
				},
			},
		],
		expectedProposals: [],
	},
]);

export function getAssistantEvalCases() {
	for (const testCase of CASES) {
		validateCase(testCase);
	}
	return [...CASES];
}
