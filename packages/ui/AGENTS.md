IMPORTANT:
This package is shared between marketing, web and mobile packages. If you are changing anything here, you MUST seek confirmation or sound off to the user to visually QA all 3 apps to make sure that nothing is broken, specifying what exactly has changed and what to look out for.

Design tokens must have a single source of truth in `src/tokens.json`.

- Update `src/tokens.json` when changing shared colors, spacing, radii, fonts, or shadow values.
- Keep `src/tokens.ts` and `src/tokens.cjs` as thin wrappers around `src/tokens.json`; do not duplicate literal token values in either wrapper.
- `src/tokens.ts` is for TypeScript/ESM consumers, and `src/tokens.cjs` exists only so CommonJS config files such as Nativewind/Tailwind config can `require("@solenne/ui/tokens")`.
