import assert from "node:assert/strict";
import test from "node:test";
import { isActionability, normalizeActionability } from "./actionability.ts";

test("normalizeActionability defaults missing values to action", () => {
	assert.equal(normalizeActionability(undefined), "action");
	assert.equal(normalizeActionability(null), "action");
	assert.equal(normalizeActionability("unknown"), "action");
});

test("normalizeActionability preserves explicit actionability values", () => {
	assert.equal(normalizeActionability("action"), "action");
	assert.equal(normalizeActionability("fyi"), "fyi");
});

test("isActionability only accepts supported values", () => {
	assert.equal(isActionability("action"), true);
	assert.equal(isActionability("fyi"), true);
	assert.equal(isActionability("optional"), false);
});
