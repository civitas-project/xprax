import { expect, test } from "bun:test";

const source = await Bun.file("fixtures/atlas.kdl").text();
test("compile reproducible destructive confirmation with stable references", async () => {
	const { compile } = await import("../interchange/interaction");
	const a = compile(source);
	expect(JSON.stringify(a)).toBe(JSON.stringify(compile(source)));
	expect(compile(source.replace("Cancel", "Back")).model.actions[0].id).toBe(
		"cancel",
	);
	for (const [from, to, code] of [
		["version 1", "version 2", "version"],
		["#false", "#true", "intent"],
		['"cancel" label', '"confirm" label', "duplicate"],
		["dismiss", "submit", "submit"],
		["dismiss", "exec", "effect"],
		['initial-focus "cancel"', 'initial-focus "none"', "focus"],
		["title ", 'title "Other"; title ', "duplicate"],
		["feedback", "other", "field"],
	])
		expect(() => compile(source.replace(from, to))).toThrow(
			new RegExp(`${code}.*atlas.kdl:`),
		);
});
