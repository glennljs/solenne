import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		coverage: {
			exclude: [
				"convex/_generated/**",
				"convex/**/*.vitest.ts",
				"convex/**/*.test.ts",
				"convex/ingestion_actions.ts",
				"evals/**",
				"packages/**",
			],
			thresholds: {
				statements: 80,
				lines: 80,
				functions: 80,
				branches: 60,
			},
		},
		environment: "edge-runtime",
		include: ["convex/**/*.vitest.ts"],
		server: {
			deps: {
				inline: ["convex-test"],
			},
		},
	},
});
