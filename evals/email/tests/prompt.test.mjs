import test from "node:test";
import assert from "node:assert/strict";
import { buildEmail } from "../cases/helpers.mjs";
import {
	buildExtractionText,
	buildPrompt,
	getPromptTemplate,
	getResponseSchema,
} from "../prompt.mjs";

test("buildExtractionText preserves forwarded body content", () => {
	const email = buildEmail({
		subject: "Fwd: Year 5 camp information",
		fromName: "Parent Coordinator",
		fromAddress: "coordinator@pta.example",
		snippet:
			"Forwarding the camp note: permission slip due Friday and the transport fee is due Wednesday.",
		normalizedText: [
			"Forwarded message",
			"",
			"Dear families,",
			"",
			"Year 5 camp will run from Thursday, April 18 to Friday, April 19 at Red Hill Camp.",
			"Please return the signed permission slip by Friday, April 12.",
			"The transport fee of $24 is due by Wednesday, April 10.",
			"",
			"Regards,",
			"Camp Committee",
		].join("\n"),
	});

	const text = buildExtractionText(email);

	assert.match(text, /Forwarded message/);
	assert.match(text, /Year 5 camp will run from Thursday, April 18 to Friday, April 19 at Red Hill Camp\./);
	assert.match(text, /Please return the signed permission slip by Friday, April 12\./);
	assert.match(text, /The transport fee of \$24 is due by Wednesday, April 10\./);
});

test("buildExtractionText strips quoted replies while keeping latest body", () => {
	const email = buildEmail({
		subject: "Re: Re: After-school pickup today",
		fromName: "Ms. Rao",
		fromAddress: "teacher@greenfield-primary.edu.sg",
		snippet:
			"Please note the pickup change: parents should come at the side gate at 4:15 PM instead of 4:30 PM.",
		normalizedText: [
			"Hi all,",
			"",
			"Please come to the side gate at 4:15 PM today.",
			"",
			"> On Tue, Apr 1, 2026 at 8:10 AM, School Office wrote:",
			"> The original pickup time was 4:30 PM at the main gate.",
			"",
			"Thanks,",
			"Ms. Rao",
		].join("\n"),
	});

	const text = buildExtractionText(email);

	assert.match(text, /Please come to the side gate at 4:15 PM today\./);
	assert.doesNotMatch(text, /The original pickup time was 4:30 PM at the main gate\./);
});

test("response schema requires actionability on every candidate", () => {
	const schema = getResponseSchema();
	const candidateSchema = schema.schema.properties.candidates.items;

	assert.ok(candidateSchema.required.includes("actionability"));
	assert.deepEqual(candidateSchema.properties.actionability.enum, [
		"action",
		"fyi",
	]);
});

test("buildPrompt supports run-scoped template overrides", () => {
	const email = buildEmail({
		subject: "Trip fee due",
		snippet: "Fee due Friday",
		normalizedText: "Please pay the trip fee by Friday.",
	});

	const prompt = buildPrompt(email, {
		promptTemplateOverride:
			"Custom extractor instructions.\n\nEmail block:\n{{EMAIL_INPUT}}",
	});

	assert.match(prompt, /Custom extractor instructions\./);
	assert.match(prompt, /Please pay the trip fee by Friday\./);
});

test("getPromptTemplate exposes the current production prompt template", () => {
	const template = getPromptTemplate();

	assert.match(template, /You extract household coordination candidates/);
	assert.match(template, /\{\{EMAIL_INPUT\}\}/);
});
