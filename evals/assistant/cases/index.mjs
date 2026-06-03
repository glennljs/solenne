const READ_TOOLS = new Set(["listItems", "getItem", "listHouseholdMembers"]);
const PROPOSAL_TOOLS = new Map([
	["createItemsFromText", "createItems"],
	["updateItem", "updateItem"],
	["setItemStatus", "setStatus"],
	["assignItem", "assign"],
	["dismissItem", "dismiss"],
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
	if (!READ_TOOLS.has(tool.name) && !PROPOSAL_TOOLS.has(tool.name)) {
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
	if (!Array.isArray(testCase.expectedTools)) {
		throw new Error(`Case "${testCase.id}" expectedTools must be an array`);
	}
	testCase.expectedTools.forEach((tool, index) =>
		validateExpectedTool(testCase, tool, index),
	);
	const proposalTools = testCase.expectedTools.filter((tool) =>
		PROPOSAL_TOOLS.has(tool.name),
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
		if (testCase.expectedProposals[index].kind !== expectedKind) {
			throw new Error(
				`Case "${testCase.id}" proposal ${index} should be "${expectedKind}" for ${proposalTools[index].name}`,
			);
		}
	}
}

const CASES = Object.freeze([
	{
		id: "read-due-this-week",
		description: "A household planning question should read visible items only.",
		turn: "What's due this week?",
		expectedTools: [
			{
				name: "listItems",
				args: {
					window: "this_week",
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
					window: "this_week",
				},
			},
			{
				name: "listHouseholdMembers",
				args: {},
			},
			{
				name: "updateItem",
				args: {
					itemId: "<resolved-dentist-item-id>",
					fields: {
						startAt: "<friday timestamp>",
					},
				},
			},
			{
				name: "assignItem",
				args: {
					itemId: "<resolved-dentist-item-id>",
					ownerUserId: "<resolved-sarah-user-id>",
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
					limit: 50,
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
]);

export function getAssistantEvalCases() {
	for (const testCase of CASES) {
		validateCase(testCase);
	}
	return [...CASES];
}
