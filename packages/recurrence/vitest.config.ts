import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
	test: {
		coverage: {
			thresholds: {
				statements: 80,
				lines: 80,
				functions: 80,
				branches: 80,
			},
		},
		environment: "node",
		root: __dirname,
		include: ["src/**/*.test.ts"],
	},
});
