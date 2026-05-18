import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tanstackRouter from "@tanstack/router-plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
	envDir: resolve(__dirname, "../.."),
	resolve: {
		dedupe: ["react", "react-dom"],
		alias: {
			"@": resolve(__dirname, "./src"),
			"@convex": resolve(__dirname, "../../convex"),
			"@solenne/calendar": resolve(
				__dirname,
				"../../packages/calendar/src/index.ts",
			),
			"@solenne/items": resolve(
				__dirname,
				"../../packages/items/src/index.ts",
			),
			"@solenne/timezones": resolve(
				__dirname,
				"../../packages/timezones/src/index.ts",
			),
			"@solenne/ui/tokens.css": resolve(
				__dirname,
				"../../packages/ui/src/tokens.css",
			),
			"@solenne/ui/styles.css": resolve(
				__dirname,
				"../../packages/ui/src/styles.css",
			),
			"@solenne/ui": resolve(__dirname, "../../packages/ui/src/index.ts"),
		},
	},
	plugins: [
		tanstackRouter({
			routesDirectory: "./src/routes",
			generatedRouteTree: "./src/routeTree.gen.ts",
			autoCodeSplitting: true,
		}),
		react(),
		tailwindcss(),
	],
	test: {
		coverage: {
			exclude: [
				"src/routeTree.gen.ts",
				"src/test/**",
				"src/**/*.test.{ts,tsx}",
				"src/vite-env.d.ts",
			],
			thresholds: {
				statements: 55,
				lines: 60,
				functions: 50,
				branches: 50,
			},
		},
		environment: "jsdom",
		globals: true,
		setupFiles: "./src/test/setup.ts",
	},
});
