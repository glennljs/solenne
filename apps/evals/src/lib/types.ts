export type BreakdownRow = {
	cases?: number;
	exactMatches?: number;
	truePositive?: number;
	falsePositive?: number;
	falseNegative?: number;
	fieldMismatchCount?: number;
	expected?: number;
	predicted?: number;
};

export type EvalCandidate = {
	title: string;
	itemType?: string;
	summary?: string | null;
	evidenceText?: string | null;
	requiresReview?: boolean | null;
};

export type EvalFieldMismatch = {
	title: string;
	field: string;
	expected: unknown;
	predicted: unknown;
	semanticRescue?: boolean;
};

export type EvalMatch = {
	expected: EvalCandidate;
	predicted: EvalCandidate;
	fieldMismatches: string[];
	semanticRescue?: boolean;
	judgeRationale?: string;
};

export type SemanticRescue = {
	expectedTitle: string;
	predictedTitle: string;
	rationale: string;
};

export type SemanticJudgment = {
	expectedTitle: string;
	predictedTitle: string;
	equivalent: boolean;
	dangerousMismatch: boolean;
	rationale: string;
};

export type EvalCaseScore = {
	caseId: string;
	description: string;
	category: string;
	tags: string[];
	expectedCount: number;
	predictedCount: number;
	truePositive: number;
	falseNegative: number;
	falsePositive: number;
	fieldMismatchCount: number;
	exactMatch: boolean;
	requiresReviewChecks: number;
	requiresReviewMatches: number;
	missing: EvalCandidate[];
	extra: EvalCandidate[];
	fieldMismatches: EvalFieldMismatch[];
	matched: EvalMatch[];
	semanticRescueCount?: number;
	semanticRescues?: SemanticRescue[];
	semanticJudgments?: SemanticJudgment[];
	error?: string | null;
	rawText?: string | null;
};

export type AggregateMetrics = {
	precision: number;
	recall: number;
	f1: number;
	exactMatchRate: number;
	falsePositiveRateOnNegativeEmails: number;
	requiresReviewAgreementRate: number;
};

export type AggregateTotals = {
	cases: number;
	exactMatches: number;
	expectedCandidates: number;
	predictedCandidates: number;
	truePositive: number;
	falsePositive: number;
	falseNegative: number;
	fieldMismatchCount: number;
	requiresReviewChecks: number;
	requiresReviewMatches: number;
	errorCount: number;
	semanticRescueCount?: number;
	negativeCases: number;
	negativeCasesWithPredictions: number;
};

export type WorstCase = {
	caseId: string;
	description: string;
	tags: string[];
	falseNegative: number;
	falsePositive: number;
	fieldMismatchCount: number;
};

export type AggregateSection = {
	totals: AggregateTotals;
	metrics: AggregateMetrics;
	perTag: Record<string, BreakdownRow>;
	perItemType: Record<string, BreakdownRow>;
	worstCases: WorstCase[];
};

export type JudgeSummary = {
	provider: string | null;
	model: string | null;
	cachePath: string | null;
	cacheHits: number;
	cacheMisses: number;
	judgmentCount: number;
	rescueCount: number;
	errorCount: number;
};

export type RunConfig = {
	provider: string;
	model: string;
	temperature: number | null;
	maxCases: number | null;
	randomSeed: string;
	preset: string | null;
	casesPerCategory: number | null;
	minIntervalMs: number | null;
	verbose: boolean;
	logPrompt: boolean;
	logRawText: boolean;
	promptOverride:
		| {
				enabled: boolean;
				filePath: string;
		  }
		| null;
	semanticJudge:
		| {
				provider: string;
				model: string;
				cachePath: string;
				minIntervalMs: number | null;
		  }
		| null;
};

export type RunSelection = {
	preset: string | null;
	casesPerCategory: number | null;
	randomSeed: string;
	tags: string[];
	caseIds: string[];
	maxCases: number | null;
	totalCaseCount: number;
	selectedCaseCount: number;
};

export type RunReport = {
	runConfig: RunConfig;
	selection: RunSelection;
	strictAggregate: AggregateSection;
	semanticAggregate: AggregateSection | null;
	judgeSummary: JudgeSummary | null;
	strictCaseScores: EvalCaseScore[];
	semanticCaseScores: EvalCaseScore[];
};

export type RunListItem = {
	id: string;
	startedAt: string | null;
	model: string | null;
	preset: string | null;
	selectedCaseCount: number | null;
	strictF1: number | null;
	semanticF1: number | null;
	exactMatchRate: number | null;
	semanticExactMatchRate: number | null;
	hasSemanticJudge: boolean;
	parseError: string | null;
};

export type RunDetail = {
	id: string;
	startedAt: string | null;
	summary: string | null;
	log: string | null;
	parseError: string | null;
	report: RunReport | null;
};

export type LaunchEvalRequest = {
	model: string;
	temperature: string;
	preset: string;
	casesPerCategory: string;
	maxCases: string;
	tags: string;
	caseIds: string;
	semanticJudge: boolean;
	judgeModel: string;
	verbose: boolean;
	logPrompt: boolean;
	logRawText: boolean;
	usePromptOverride: boolean;
	promptTemplate: string;
};

export type ActiveRunStatus = {
	status: "running" | "completed" | "failed";
	runId: string;
	startedAt: string;
	endedAt: string | null;
	exitCode: number | null;
	command: string;
	outputDir: string;
	config: LaunchEvalRequest;
	logLines: string[];
};
