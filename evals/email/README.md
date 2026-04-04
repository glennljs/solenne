# Email Extraction Evals

Standalone offline harness for prompt, model, and parameter selection.

## What It Does

- loads a synthetic gold fixture corpus under [`evals/email/cases`](/Users/glennlee/Documents/solenne/evals/email/cases)
- calls a provider adapter, starting with OpenRouter
- scores candidate output against human-authored expectations
- writes `summary.md` and `results.json` into `evals/email/output/<timestamp>/`
- writes a detailed `run.log` with per-case execution and provider diagnostics

## Commands

- `pnpm eval:email`
- `pnpm eval:email:smoke`
- `pnpm eval:email -- --model z-ai/glm-4.5-air:free --max-cases 10`
- `pnpm eval:email -- --max-cases 10 --random-seed sample-a`
- `pnpm eval:email -- --preset smoke --cases-per-category 2`
- `pnpm eval:email -- --preset smoke --verbose`
- `pnpm eval:email -- --case-ids single-event-school-concert --log-prompt --log-raw-text`
- `pnpm eval:email -- --preset smoke --semantic-judge --judge-model openai/gpt-4.1-mini`
- `pnpm eval:email -- --tags ambiguous,bad-english`
- `pnpm test:eval:email`

## Environment

The runner supports these environment variables:

- `EMAIL_EVAL_PROVIDER`
- `EMAIL_EVAL_MODEL`
- `EMAIL_EVAL_TEMPERATURE`
- `EMAIL_EVAL_MIN_INTERVAL_MS`
- `EMAIL_EVAL_RANDOM_SEED`
- `EMAIL_EVAL_OUTPUT_DIR`
- `EMAIL_EVAL_VERBOSE`
- `EMAIL_EVAL_LOG_PROMPT`
- `EMAIL_EVAL_LOG_RAW_TEXT`
- `EMAIL_EVAL_SEMANTIC_JUDGE`
- `EMAIL_EVAL_JUDGE_PROVIDER`
- `EMAIL_EVAL_JUDGE_MODEL`
- `EMAIL_EVAL_JUDGE_MIN_INTERVAL_MS`
- `EMAIL_EVAL_JUDGE_CACHE_PATH`
- `OPENROUTER_API_KEY`
- `OPENROUTER_MODEL`
- `OPENROUTER_BASE_URL`

The CLI auto-loads repo-root `.env` and `.env.local` before running. Shell environment variables and CLI flags still take precedence over file-loaded values.

Detailed logging:

- `run.log` is always written to the output directory
- `--verbose` also streams log lines to stdout
- `--log-prompt` includes full prompts in `run.log`
- `--log-raw-text` includes raw model text in `run.log`

## Semantic Judge

The optional semantic judge adds a second-pass rescue step on top of strict matching.

- strict matching remains the primary score
- the judge only reviews unmatched expected and predicted pairs within the same email
- judge-approved rescues appear in separate semantic-adjusted metrics
- decisions are cached in `evals/email/cache/semantic-judge-cache.json` by default

Recommended usage:

- `pnpm eval:email -- --preset smoke --semantic-judge --judge-model <model-id>`

Use a separate judge model where possible. If semantic judge is enabled without a judge model, the harness fails fast.

## Sampling

When `--max-cases` is set, the harness shuffles the filtered case set before slicing so the subset is not biased by fixture registration order.

- Default seed: `default`
- Override with `--random-seed <value>` or `EMAIL_EVAL_RANDOM_SEED`
- The chosen seed is recorded in the run summary and `results.json`

## Smoke Preset

The `smoke` preset selects 2 emails from each major fixture category:

- `no-relevant-content`
- `single-clear-item`
- `multi-item`
- `ambiguous`
- `bad-english`
- `format-noise`
- `edge-cases`

That yields 14 total OpenRouter calls by default, throttled to at most 1 call per second.
