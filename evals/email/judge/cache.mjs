import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

function stableStringify(value) {
	if (Array.isArray(value)) {
		return `[${value.map((item) => stableStringify(item)).join(",")}]`;
	}
	if (value && typeof value === "object") {
		return `{${Object.keys(value)
			.sort()
			.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
			.join(",")}}`;
	}
	return JSON.stringify(value);
}

export class SemanticJudgeCache {
	constructor(cachePath, logger = null) {
		this.cachePath = cachePath;
		this.logger = logger;
		this.entries = {};
		this.loaded = false;
	}

	async load() {
		if (this.loaded) return;
		try {
			const raw = await readFile(this.cachePath, "utf8");
			const parsed = JSON.parse(raw);
			this.entries =
				parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
		} catch (error) {
			if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) {
				throw error;
			}
			this.entries = {};
		}
		this.loaded = true;
	}

	makeKey(payload) {
		return createHash("sha256")
			.update(stableStringify(payload))
			.digest("hex");
	}

	get(payload) {
		const key = this.makeKey(payload);
		return this.entries[key] ? { key, value: this.entries[key] } : { key, value: null };
	}

	setByKey(key, value) {
		this.entries[key] = value;
	}

	async save() {
		await mkdir(path.dirname(this.cachePath), { recursive: true });
		await writeFile(
			this.cachePath,
			`${JSON.stringify(this.entries, null, 2)}\n`,
			"utf8",
		);
		this.logger?.info("semantic judge cache saved", {
			cachePath: this.cachePath,
			entryCount: Object.keys(this.entries).length,
		});
	}
}

