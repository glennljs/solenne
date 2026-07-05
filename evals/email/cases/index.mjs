import { validateEvalCase } from "../schema.mjs";
import { ambiguousCases } from "./ambiguous.mjs";
import { badEnglishCases } from "./bad-english.mjs";
import { edgeCaseCases } from "./edge-cases.mjs";
import { formatNoiseCases } from "./format-noise.mjs";
import { kidTaggingCases } from "./kid-tagging.mjs";
import { multiItemCases } from "./multi-item.mjs";
import { noRelevantContentCases } from "./no-relevant-content.mjs";
import { singleClearItemCases } from "./single-clear-item.mjs";

const CASES_BY_CATEGORY = Object.freeze({
	"no-relevant-content": noRelevantContentCases,
	"single-clear-item": singleClearItemCases,
	"multi-item": multiItemCases,
	ambiguous: ambiguousCases,
	"bad-english": badEnglishCases,
	"format-noise": formatNoiseCases,
	"edge-cases": edgeCaseCases,
	"kid-tagging": kidTaggingCases,
});

const ALL_CASES = Object.freeze(
	Object.entries(CASES_BY_CATEGORY).flatMap(([category, cases]) =>
		cases.map((testCase) => ({ ...testCase, category })),
	),
);

function assertUniqueIds(cases) {
	const seen = new Set();
	for (const testCase of cases) {
		if (seen.has(testCase.id)) {
			throw new Error(`Duplicate eval case id: ${testCase.id}`);
		}
		seen.add(testCase.id);
	}
}

export function getEvalCases() {
	ALL_CASES.forEach((testCase) => validateEvalCase(testCase));
	assertUniqueIds(ALL_CASES);
	return [...ALL_CASES];
}

function selectSmokeCases(cases, casesPerCategory) {
	return Object.keys(CASES_BY_CATEGORY).flatMap((category) =>
		cases
			.filter((testCase) => testCase.category === category)
			.slice(0, casesPerCategory),
	);
}

function hashSeed(seed) {
	let hash = 2166136261;
	for (const char of String(seed)) {
		hash ^= char.charCodeAt(0);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}

function createSeededRandom(seed) {
	let state = hashSeed(seed) || 1;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let value = Math.imul(state ^ (state >>> 15), 1 | state);
		value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}

function shuffleCases(cases, seed) {
	const random = createSeededRandom(seed);
	const shuffled = [...cases];
	for (let index = shuffled.length - 1; index > 0; index -= 1) {
		const swapIndex = Math.floor(random() * (index + 1));
		[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
	}
	return shuffled;
}

export function selectEvalCases(
	cases,
	{
		tags = [],
		caseIds = [],
		maxCases = null,
		preset = null,
		casesPerCategory = 2,
		randomSeed = "default",
	} = {},
) {
	let selected = [...cases];

	if (preset === "smoke") {
		selected = selectSmokeCases(selected, casesPerCategory);
	}

	if (tags.length > 0) {
		selected = selected.filter((testCase) =>
			tags.every((tag) => testCase.tags.includes(tag)),
		);
	}

	if (caseIds.length > 0) {
		const wanted = new Set(caseIds);
		selected = selected.filter((testCase) => wanted.has(testCase.id));
	}

	if (typeof maxCases === "number" && Number.isFinite(maxCases) && maxCases > 0) {
		selected = shuffleCases(selected, randomSeed).slice(0, maxCases);
	}

	return { cases: selected, randomSeed };
}
