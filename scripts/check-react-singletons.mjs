import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const browserReactVersion = "19.2.4";
const uiReactPeerRange = ">=19.2.0 <20.0.0";
const allowedMobileReactVersion = "19.2.3";
const viteApps = ["apps/marketing", "apps/web", "apps/evals"];
const failures = [];

const readJson = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));

const dependencyVersion = (manifest, name) =>
	manifest.dependencies?.[name] ??
	manifest.devDependencies?.[name] ??
	manifest.peerDependencies?.[name];

const listFiles = (directory) => {
	const entries = readdirSync(directory, { withFileTypes: true });
	const files = [];

	for (const entry of entries) {
		const entryPath = join(directory, entry.name);

		if (entry.isDirectory()) {
			files.push(...listFiles(entryPath));
			continue;
		}

		if (entry.isFile()) {
			files.push(entryPath);
		}
	}

	return files;
};

for (const app of viteApps) {
	const manifest = readJson(`${app}/package.json`);
	const reactVersion = dependencyVersion(manifest, "react");
	const reactDomVersion = dependencyVersion(manifest, "react-dom");

	if (reactVersion !== `^${browserReactVersion}`) {
		failures.push(`${app} must depend on react ^${browserReactVersion}`);
	}

	if (reactDomVersion !== `^${browserReactVersion}`) {
		failures.push(`${app} must depend on react-dom ^${browserReactVersion}`);
	}

	const viteConfigPath = `${app}/vite.config.ts`;
	const viteConfig = readFileSync(join(root, viteConfigPath), "utf8");

	if (!viteConfig.includes('dedupe: ["react", "react-dom"]')) {
		failures.push(`${viteConfigPath} must dedupe react and react-dom`);
	}
}

const mobileManifest = readJson("apps/mobile/package.json");
const mobileReactVersion = dependencyVersion(mobileManifest, "react");

if (mobileReactVersion !== allowedMobileReactVersion) {
	failures.push(
		`apps/mobile must keep Expo-compatible react ${allowedMobileReactVersion}`,
	);
}

for (const sourcePath of listFiles(join(root, "apps/mobile/src"))) {
	if (!/\.[cm]?[tj]sx?$/.test(sourcePath)) continue;

	const source = readFileSync(sourcePath, "utf8");

	if (source.includes('from "@solenne/ui"')) {
		failures.push("apps/mobile must import @solenne/ui/tokens, not @solenne/ui");
	}
}

const uiManifest = readJson("packages/ui/package.json");

for (const dependencyGroup of ["dependencies", "peerDependencies", "devDependencies"]) {
	const reactVersion = uiManifest[dependencyGroup]?.react;
	const reactDomVersion = uiManifest[dependencyGroup]?.["react-dom"];

	if (dependencyGroup === "dependencies") {
		if (reactVersion || reactDomVersion) {
			failures.push("packages/ui must not list react or react-dom in dependencies");
		}
		continue;
	}

	if (
		dependencyGroup === "peerDependencies" &&
		reactVersion !== uiReactPeerRange
	) {
		failures.push(
			`packages/ui peerDependencies must list react ${uiReactPeerRange}`,
		);
		continue;
	}

	if (
		dependencyGroup === "peerDependencies" &&
		reactDomVersion !== uiReactPeerRange
	) {
		failures.push(
			`packages/ui peerDependencies must list react-dom ${uiReactPeerRange}`,
		);
		continue;
	}

	if (
		dependencyGroup === "devDependencies" &&
		reactVersion !== `^${browserReactVersion}`
	) {
		failures.push(
			`packages/ui ${dependencyGroup} must list react ^${browserReactVersion}`,
		);
	}

	if (
		dependencyGroup === "devDependencies" &&
		reactDomVersion !== `^${browserReactVersion}`
	) {
		failures.push(
			`packages/ui ${dependencyGroup} must list react-dom ^${browserReactVersion}`,
		);
	}
}

if (uiManifest.peerDependenciesMeta?.["react-dom"]?.optional !== true) {
	failures.push("packages/ui must mark react-dom as an optional peer dependency");
}

for (const app of viteApps) {
	const depsDir = join(root, app, "node_modules/.vite/deps");

	if (!existsSync(depsDir)) continue;

	for (const fileName of readdirSync(depsDir)) {
		if (!fileName.endsWith(".js")) continue;

		const source = readFileSync(join(depsDir, fileName), "utf8");
		const embeddedReactVersions = [
			...source.matchAll(/node_modules\/\.pnpm\/react@([^/]+)\/node_modules\/react/g),
		].map((match) => match[1]);

		for (const version of embeddedReactVersions) {
			if (version !== browserReactVersion) {
				failures.push(`${app} Vite cache ${fileName} embeds react@${version}`);
			}
		}
	}
}

if (failures.length > 0) {
	console.error("React singleton check failed:");

	for (const failure of failures) {
		console.error(`- ${failure}`);
	}

	process.exit(1);
}

console.log("React singleton check passed.");
