# Assistant Tool-Calling Evals

Small offline contract harness for PRD C assistant tool routing.

## Offline Commands

- `pnpm eval:assistant -- --dry-run`
- `pnpm eval:assistant -- --case-ids move-dentist-and-assign`
- `pnpm test:eval:assistant`

The dry run validates scripted turns, expected tool calls, proposal kinds, and the no-write-before-confirm contract. Normal runs write the selected fixture set to `evals/assistant/output/` for manual or model-run comparison.

## Live Ask Sol Runner

The live runner sends prompts through the deployed `assistant.sendMessage` action,
then reads the Agent component's stored messages to show the exact tool calls.
It only accepts `dev` or `local` deployments.

```bash
pnpm eval:assistant:live -- \
  --user-id <dev-user-id> \
  --prompt "What's due this week?"
```

Repeat `--prompt` to exercise multi-turn behavior on the same thread:

```bash
pnpm eval:assistant:live -- \
  --user-id <dev-user-id> \
  --prompt "Assign the electricity bill to me." \
  --prompt "Actually, assign it to Jordan."
```

Useful options:

- `--reset-thread`: delete the selected Ask thread before running.
- `--thread-id <id>`: target a specific thread owned by the selected user.
- `--deployment local`: target the local Convex deployment instead of `dev`.
- `--include-tool-results`: include stored tool outputs as well as tool calls.
- `--json`: print one structured JSON report after all prompts finish.
- `--dry-run`: validate arguments without calling Convex.

Find a dev user id with:

```bash
pnpm exec convex data users --deployment dev --limit 20 --format json
```

The runner uses Convex admin identity impersonation and must remain a local
development tool. Live turns persist transcripts, consume AI quota, and can
create proposals. Prompts that explicitly confirm a proposal can mutate the
selected dev household, so use a disposable or seeded household.
