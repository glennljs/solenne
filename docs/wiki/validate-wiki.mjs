import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const wikiDir = dirname(fileURLToPath(import.meta.url));
const assetScriptPath = resolve(wikiDir, "assets/wiki.js");
const script = readFileSync(assetScriptPath, "utf8");
const expectedFiles = [
	...script.matchAll(/\bfile:\s*"([^"]+\.html)"/g),
].map((match) => match[1]);
const actualFiles = readdirSync(wikiDir)
	.filter((file) => extname(file) === ".html")
	.sort();
const errors = [];
const pageIds = new Map();

const countMatches = (source, pattern) => source.match(pattern)?.length ?? 0;
const isExternalReference = (reference) =>
	/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(reference);

for (const expectedFile of expectedFiles) {
	if (!actualFiles.includes(expectedFile)) {
		errors.push(`Missing indexed page: ${expectedFile}`);
	}
}

for (const actualFile of actualFiles) {
	if (!expectedFiles.includes(actualFile)) {
		errors.push(`HTML page is not in the wiki index: ${actualFile}`);
	}

	const absolutePath = resolve(wikiDir, actualFile);
	const source = readFileSync(absolutePath, "utf8");
	const pageId = source.match(/<body\s+[^>]*data-page="([^"]+)"/i)?.[1];
	if (!pageId) {
		errors.push(`${actualFile}: missing body data-page`);
	} else if (pageIds.has(pageId)) {
		errors.push(`${actualFile}: duplicate data-page '${pageId}' also used by ${pageIds.get(pageId)}`);
	} else {
		pageIds.set(pageId, actualFile);
	}

	if (countMatches(source, /<h1\b/gi) !== 1) {
		errors.push(`${actualFile}: expected exactly one h1`);
	}
	for (const required of [
		"data-wiki-nav",
		"data-wiki-topbar",
		"data-wiki-toc",
		"data-page-footer",
		'href="assets/wiki.css"',
		'src="assets/wiki.js"',
	]) {
		if (!source.includes(required)) {
			errors.push(`${actualFile}: missing '${required}'`);
		}
	}

	for (const match of source.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
		const reference = match[1];
		if (isExternalReference(reference)) continue;
		const pathPart = decodeURIComponent(reference.split("#", 1)[0]);
		if (!pathPart) continue;
		const target = resolve(dirname(absolutePath), pathPart);
		if (!existsSync(target)) {
			errors.push(`${actualFile}: broken local reference '${reference}'`);
		}
	}
}

const indexedPageIds = [
	...script.matchAll(/^\t(?:"([^"]+)"|([a-z][a-z0-9-]*)):\s*\{$/gm),
].map((match) => match[1] ?? match[2]);
for (const pageId of indexedPageIds) {
	if (!pageIds.has(pageId)) {
		errors.push(`Indexed page id has no matching HTML data-page: ${pageId}`);
	}
}

if (new Set(expectedFiles).size !== expectedFiles.length) {
	errors.push("Duplicate HTML filename in assets/wiki.js page index");
}

if (errors.length > 0) {
	console.error(`Wiki validation failed with ${errors.length} issue(s):`);
	for (const error of errors) console.error(`- ${error}`);
	process.exitCode = 1;
} else {
	console.log(
		`Wiki validation passed: ${actualFiles.length} pages, ${pageIds.size} unique page ids, all local references resolved.`,
	);
}
