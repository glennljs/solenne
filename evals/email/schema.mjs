import {
	ACTIONABILITY_VALUES,
	ITEM_TYPES,
	mergeDependentPrepCandidates,
	parseNoCandidateReason,
	parseExtractionResponse,
	resolveParsedExtractionCandidates,
} from "@solenne/email-extraction-core";

const REQUIRED_EMAIL_FIELDS = ["receivedAtIso"];

function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeInline(value) {
	if (typeof value !== "string") return null;
	const collapsed = value.replace(/\s+/g, " ").trim();
	return collapsed.length > 0 ? collapsed : null;
}

export function normalizeMultiline(value) {
	if (typeof value !== "string") return null;
	const normalized = value
		.replace(/\r\n/g, "\n")
		.replace(/\r/g, "\n")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
	return normalized.length > 0 ? normalized : null;
}

export function normalizeTimestamp(value) {
	if (value === null || value === undefined || value === "") return null;
	if (typeof value === "number" && Number.isFinite(value)) {
		return new Date(value).toISOString();
	}
	if (typeof value !== "string") return null;
	const parsed = Date.parse(value);
	if (!Number.isFinite(parsed)) return null;
	return new Date(parsed).toISOString();
}

function validateEmail(email, caseId) {
	if (!isRecord(email)) {
		throw new Error(`Case "${caseId}" email must be an object`);
	}

	for (const field of REQUIRED_EMAIL_FIELDS) {
		if (!normalizeInline(email[field])) {
			throw new Error(`Case "${caseId}" email.${field} is required`);
		}
	}

	if (
		!normalizeMultiline(email.normalizedText) &&
		!normalizeMultiline(email.normalizedHtml) &&
		!normalizeInline(email.subject) &&
		!normalizeInline(email.snippet)
	) {
		throw new Error(
			`Case "${caseId}" must provide at least one useful email content field`,
		);
	}
}

function validateExpectedCandidate(candidate, caseId, index) {
	if (!isRecord(candidate)) {
		throw new Error(
			`Case "${caseId}" expected candidate ${index} must be an object`,
		);
	}

	if (!ITEM_TYPES.includes(candidate.itemType)) {
		throw new Error(
			`Case "${caseId}" expected candidate ${index} has invalid itemType "${candidate.itemType}"`,
		);
	}

	if (
		candidate.actionability !== undefined &&
		!ACTIONABILITY_VALUES.includes(candidate.actionability)
	) {
		throw new Error(
			`Case "${caseId}" expected candidate ${index} has invalid actionability "${candidate.actionability}"`,
		);
	}

	if (!normalizeInline(candidate.title)) {
		throw new Error(
			`Case "${caseId}" expected candidate ${index} title is required`,
		);
	}

	if (
		candidate.titleAliases !== undefined &&
		(!Array.isArray(candidate.titleAliases) ||
			candidate.titleAliases.some((alias) => !normalizeInline(alias)))
	) {
		throw new Error(
			`Case "${caseId}" expected candidate ${index} titleAliases must be an array of non-empty strings`,
		);
	}

	for (const field of ["dueAtIso", "startAtIso", "endAtIso"]) {
		if (candidate[field] !== undefined && candidate[field] !== null) {
			if (!normalizeTimestamp(candidate[field])) {
				throw new Error(
					`Case "${caseId}" expected candidate ${index} ${field} must be ISO-8601`,
				);
			}
		}
	}

	if (
		candidate.allDay !== undefined &&
		candidate.allDay !== null &&
		typeof candidate.allDay !== "boolean"
	) {
		throw new Error(
			`Case "${caseId}" expected candidate ${index} allDay must be boolean, null, or undefined`,
		);
	}

	if (
		candidate.requiresReview !== undefined &&
		typeof candidate.requiresReview !== "boolean"
	) {
		throw new Error(
			`Case "${caseId}" expected candidate ${index} requiresReview must be boolean when provided`,
		);
	}

	if (
		candidate.kidName !== undefined &&
		candidate.kidName !== null &&
		!normalizeInline(candidate.kidName)
	) {
		throw new Error(
			`Case "${caseId}" expected candidate ${index} kidName must be a non-empty string or null`,
		);
	}
}

function validateHouseholdKids(householdKids, caseId) {
	if (householdKids === undefined) return;
	if (!Array.isArray(householdKids)) {
		throw new Error(`Case "${caseId}" householdKids must be an array`);
	}
	householdKids.forEach((kid, index) => {
		if (!isRecord(kid) || !normalizeInline(kid.name)) {
			throw new Error(
				`Case "${caseId}" householdKids[${index}] must have a non-empty name`,
			);
		}
		if (
			kid.aliases !== undefined &&
			(!Array.isArray(kid.aliases) ||
				kid.aliases.some((alias) => !normalizeInline(alias)))
		) {
			throw new Error(
				`Case "${caseId}" householdKids[${index}] aliases must be non-empty strings`,
			);
		}
	});
}

export function validateEvalCase(testCase) {
	if (!isRecord(testCase)) {
		throw new Error("Eval case must be an object");
	}

	const id = normalizeInline(testCase.id);
	if (!id) throw new Error("Eval case id is required");

	if (!normalizeInline(testCase.description)) {
		throw new Error(`Case "${id}" description is required`);
	}

	if (!Array.isArray(testCase.tags) || testCase.tags.length === 0) {
		throw new Error(`Case "${id}" tags must be a non-empty array`);
	}

	if (testCase.tags.some((tag) => !normalizeInline(tag))) {
		throw new Error(`Case "${id}" tags must contain only non-empty strings`);
	}

	validateEmail(testCase.email, id);
	validateHouseholdKids(testCase.householdKids, id);

	if (!Array.isArray(testCase.expectedCandidates)) {
		throw new Error(`Case "${id}" expectedCandidates must be an array`);
	}

	testCase.expectedCandidates.forEach((candidate, index) =>
		validateExpectedCandidate(candidate, id, index),
	);
}

export function normalizeCandidate(candidate) {
	return {
		actionability: ACTIONABILITY_VALUES.includes(candidate.actionability)
			? candidate.actionability
			: "action",
		itemType: ITEM_TYPES.includes(candidate.itemType) ? candidate.itemType : null,
		title: normalizeInline(candidate.title),
		titleAliases: Array.isArray(candidate.titleAliases)
			? candidate.titleAliases.map((alias) => normalizeInline(alias)).filter(Boolean)
			: [],
		summary: normalizeInline(candidate.summary),
		location: normalizeInline(candidate.location),
		dueAtIso: normalizeTimestamp(candidate.dueAtIso ?? candidate.dueAt),
		startAtIso: normalizeTimestamp(candidate.startAtIso ?? candidate.startAt),
		endAtIso: normalizeTimestamp(candidate.endAtIso ?? candidate.endAt),
		allDay:
			typeof candidate.allDay === "boolean" ? candidate.allDay : candidate.allDay ?? null,
		confidenceScore:
			typeof candidate.confidenceScore === "number" &&
			Number.isFinite(candidate.confidenceScore)
				? candidate.confidenceScore
				: null,
		requiresReview:
			typeof candidate.requiresReview === "boolean"
				? candidate.requiresReview
				: false,
		evidenceText: normalizeInline(candidate.evidenceText),
		kidName: normalizeInline(candidate.kidName),
	};
}

function parseEvalTimestamp(value) {
	if (value === null || value === undefined || value === "") return undefined;
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value !== "string") return undefined;
	const parsed = Date.parse(value);
	return Number.isFinite(parsed) ? parsed : undefined;
}

function getEvalTimezone(email) {
	if (!isRecord(email)) return undefined;
	const sourceTimezone = normalizeInline(email.timezone);
	if (sourceTimezone) return sourceTimezone;
	const sourceTimestamp = normalizeInline(email.sentAtIso ?? email.receivedAtIso);
	if (!sourceTimestamp) return undefined;
	if (sourceTimestamp.endsWith("Z")) return "UTC";
	const match = sourceTimestamp.match(/([+-]\d{2}:\d{2})$/);
	return match ? `UTC${match[1]}` : undefined;
}

export function normalizeModelResponse(payload, email = null) {
	const noCandidateReason = parseNoCandidateReason(payload) ?? null;
	const parsedCandidates = mergeDependentPrepCandidates(
		parseExtractionResponse(payload),
	);
	if (!isRecord(email)) {
		return { candidates: parsedCandidates, noCandidateReason };
	}
	const receivedAt = parseEvalTimestamp(email.receivedAtIso ?? email.receivedAt);
	if (receivedAt === undefined) {
		return { candidates: parsedCandidates, noCandidateReason };
	}
	return {
		candidates: resolveParsedExtractionCandidates(parsedCandidates, {
			sentAt: parseEvalTimestamp(email.sentAtIso ?? email.sentAt),
			receivedAt,
			timezone: getEvalTimezone(email),
		}),
		noCandidateReason,
	};
}
