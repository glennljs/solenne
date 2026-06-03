# Natural-Language Quick-Create Evals

Small offline harness for the PRD A quick-create prompt and response schema.

## Commands

- `pnpm eval:nl -- --dry-run`
- `pnpm eval:nl -- --model <openrouter-model>`
- `pnpm eval:nl -- --case-ids two-drafts-fees-dentist --log-prompt --log-raw-text`
- `pnpm test:eval:nl`

`--dry-run` validates the utterance fixtures without calling a provider. Normal runs use OpenRouter
with `NL_EVAL_MODEL`, `EMAIL_EVAL_MODEL`, or `OPENROUTER_MODEL`.
