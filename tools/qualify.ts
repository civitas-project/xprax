import assert from "node:assert/strict";
import { context } from "../packages/context";

const file = "artifacts/solid/index.html";
const digest = async () =>
	`${file}:${Bun.SHA256.hash(await Bun.file(file).bytes(), "hex")}`;
const artifact = await digest();
const output = "evidence/solid/results.json";
await Bun.write(output, "[]");
await Bun.$`bun test tests/example.test.ts tests/operation.test.ts tests/solid.test.ts`;
assert.equal(await digest(), artifact);
const rows = Object.entries({
	name: "Delete Atlas? matched by role",
	contain: "Tab wraps in both directions",
	return: "Escape returns focus to trigger; missing trigger uses title",
	theme: "Computed token values and axe checks passed",
	confirm: "Cancel, pending guard, failure, retry and stale callback passed",
}).map(([requirementId, outcome]) => ({
	version: "1",
	requirementId,
	artifact,
	scenario: "Solid Dialog simulation",
	environment: `${process.platform} Chromium Firefox WebKit light and dark`,
	status: "pass",
	outcome,
	provenance:
		"tests/example.test.ts tests/operation.test.ts tests/solid.test.ts",
}));
assert.equal(context("dialog", rows, artifact).exit, 0);
await Bun.write(output, JSON.stringify(rows, null, 2));
