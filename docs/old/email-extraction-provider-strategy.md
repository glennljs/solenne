# Email Extraction Provider Strategy

Solenne's email extraction pipeline is intentionally split into two layers:

- ingestion domain logic: message cleanup, prompt construction, output validation, and persistence
- provider adapter logic: authentication, request formatting, and response parsing for a specific model vendor

## Current Prelaunch Choice

Prelaunch development uses OpenRouter so the full extraction flow can be exercised cheaply across models while the product is still unreleased.

This is a prelaunch-only convenience choice, not the long-term production architecture.

## Production Direction

Before production launch, email extraction must move to a single direct provider. The direct provider is still TBD.

The production cutover should:

1. Implement one direct-provider adapter.
2. Switch the default extraction config to that direct provider.
3. Verify that prompts, validation, and persisted output shapes remain unchanged.
4. Keep OpenRouter only if it is still useful for offline evaluation or staged comparisons.

## Boundary Rules

To keep the eventual migration low-maintenance:

- No OpenRouter-specific fields may leak into Convex tables or public APIs.
- The ingestion domain must call a provider-agnostic `extractCandidates(...)` boundary.
- Runs must record `provider` and `model` for observability, but business logic must not branch on specific model ids.
- Prompt versioning, canonicalization, candidate validation, and persistence must stay provider-agnostic.
