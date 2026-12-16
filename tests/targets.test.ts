import { expect, test } from "bun:test";
import { context, select } from "../packages/context";
import { rules } from "../specification/records";

test("target isolation and registration", () => {
	const base = {
		version: "1",
		artifact: "input",
		scenario: "normal",
		environment: "bun",
		outcome: "observed",
		status: "pass",
		provenance: "fixture",
	} as const;
	const rows = ["name", "contrast"].map((requirementId) => ({
		...base,
		requirementId,
	}));
	const text = context("text-contrast", rows);
	expect(text.definitions.map((d) => d.id)).toEqual(["A3"]);
	expect(text.evidence).toEqual([rows[1]]);
	expect(context("dialog", rows).evidence).toEqual([rows[0]]);
	expect(context("text-contrast", rows, "changed").exit).toBe(2);
	const third = { ...rules[0], id: "custom", applicability: "third" };
	expect(() => context("third", [])).toThrow("Unknown");
	expect(select("third", [...rules, third]).obligations).toEqual([third]);
	for (const [field, id] of [
		["dependencies", "custom"],
		["dependencies", "gone"],
		["concepts", "ghost"],
	])
		expect(() => select("third", [{ ...third, [field]: [id] }])).toThrow(
			`custom -> ${id}`,
		);
});
