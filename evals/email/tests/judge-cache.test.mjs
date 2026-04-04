import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { SemanticJudgeCache } from "../judge/cache.mjs";

test("semantic judge cache saves and reloads decisions", async () => {
	const tempDir = await mkdtemp(path.join(os.tmpdir(), "semantic-judge-cache-"));
	const cachePath = path.join(tempDir, "cache.json");
	const first = new SemanticJudgeCache(cachePath);

	try {
		await first.load();
		const payload = {
			provider: "openrouter",
			model: "judge-model",
			promptVersion: "semantic-judge-v1",
			expected: { itemType: "form", title: "Return signed permission slip" },
			predicted: { itemType: "form", title: "Return permission slip" },
		};
		const { key, value } = first.get(payload);
		assert.equal(value, null);

		first.setByKey(key, {
			equivalent: true,
			dangerousMismatch: false,
			rationale: "Cached semantic match",
		});
		await first.save();

		const second = new SemanticJudgeCache(cachePath);
		await second.load();
		const loaded = second.get(payload);
		assert.deepEqual(loaded.value, {
			equivalent: true,
			dangerousMismatch: false,
			rationale: "Cached semantic match",
		});
	} finally {
		await rm(tempDir, { recursive: true, force: true });
	}
});
