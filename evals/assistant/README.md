# Assistant Tool-Calling Evals

Small offline contract harness for PRD C assistant tool routing.

## Commands

- `pnpm eval:assistant -- --dry-run`
- `pnpm eval:assistant -- --case-ids move-dentist-and-assign`
- `pnpm test:eval:assistant`

The dry run validates scripted turns, expected tool calls, proposal kinds, and the no-write-before-confirm contract. Normal runs write the selected fixture set to `evals/assistant/output/` for manual or model-run comparison.
