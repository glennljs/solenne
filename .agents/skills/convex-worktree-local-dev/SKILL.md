---
name: convex-worktree-local-dev
description: Guides safe Convex setup for repos that use Git worktrees and may have multiple active branches at once. Use this skill when the user is doing parallel worktree work, needs isolated local Convex deployments, asks how to avoid sharing one Convex cloud dev deployment across worktrees, mentions `convex dev --configure --dev-deployment local|cloud`, or says newer Convex CLI help does not show a `--local` flag.
---

# Convex Worktree Local Dev

Prevent parallel Git worktrees from fighting over the same Convex backend.

## Core Rule

Assume multiple active worktrees will conflict if they sync backend code to the same Convex cloud dev deployment.

Do not recommend sharing one cloud dev deployment across multiple active worktrees unless exactly one worktree is actively changing or syncing Convex backend code.

## Recommended Setup

For any extra feature worktree that may be active at the same time as another worktree, configure that worktree to use a local Convex deployment:

```bash
pnpx convex dev --configure --dev-deployment local
pnpx convex dev
```

Explain why:

- The configure step selects a local dev deployment for that worktree.
- The follow-up `pnpx convex dev` command is the long-running process that must stay running in that worktree.
- This gives the worktree its own isolated local Convex backend instead of sharing a cloud dev deployment with another branch.

## Preferred Policy

- The main or default worktree may use a cloud dev deployment if that is convenient.
- Extra active worktrees should use local Convex deployments.
- Do not recommend one shared cloud dev deployment for multiple active worktrees unless only one worktree is syncing backend code.

## What to Say About Newer CLIs

If the user says `convex dev --help` does not show `--local`, tell them this is expected in newer Convex CLI versions.

Use this explanation:

- Newer Convex CLIs select local vs cloud through configuration.
- The command is:

```bash
pnpx convex dev --configure --dev-deployment local
```

- After that, run:

```bash
pnpx convex dev
```

Do not assume older flags still exist if the user's CLI help output shows otherwise.

## Verification

Tell the user to verify that each worktree is really isolated before trusting the setup.

Check Convex-related env vars in each worktree, such as:

- `CONVEX_DEPLOYMENT`
- `CONVEX_SELF_HOSTED_URL`
- Frontend-facing Convex URL vars such as `NEXT_PUBLIC_CONVEX_URL`, `VITE_CONVEX_URL`, or similar framework-specific values

If the frontend in one worktree still points at another worktree's backend, the isolation is not complete.

## Common Failure Modes

- Shared `.env.local` or copied env files across worktrees can leave the frontend pointed at the wrong backend even if `convex dev` was configured locally.
- Running `pnpx convex dev --once` is not enough for worktree isolation by itself. It performs one setup or deploy cycle and exits; it does not keep an isolated local backend running for ongoing work.
- Stopping the long-running `pnpx convex dev` process in a local worktree means that worktree no longer has an active local Convex backend to sync against.

## Response Shape

Prefer this structure:

1. Brief explanation of the conflict
2. Exact setup commands
3. Verification steps
4. One or two likely gotchas

Stay practical and concise. Give exact commands. Point out likely failure modes.
