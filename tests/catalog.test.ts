import { expect, test } from "bun:test";
import { readTokens, toDtcg } from "../interchange/index";

const source = await Bun.file("fixtures/platform.kdl").text();
test("long valid chains resolve without call stack overflow", () => {
	const doc: Record<string, unknown> = {};
	for (let i = 0; i < 12000; i++) doc[`a${i}`] = { $value: `{a${i + 1}}` };
	doc.a12000 = { $type: "dimension", $value: { value: 4, unit: "px" } };
	const result = exportTokens("dtcg", JSON.stringify(doc));
	expect(result.exitCode).toBe(0);
	expect(JSON.parse(result.stdout.toString()).tokens.a0.value).toBe(4);
});
function exportTokens(format: string, input: string) {
	return Bun.spawnSync(["bun", "tools/catalog.ts", format], {
		stdin: Buffer.from(input),
	});
}
test("both formats resolve typed aliases and retain units and precise channels", () => {
	const a = exportTokens("kdl", source);
	expect(a.exitCode).toBe(0);
	const b = exportTokens("dtcg", JSON.stringify(toDtcg(readTokens(source).ir)));
	expect(b.stdout.toString()).toBe(a.stdout.toString());
	const ink = { type: "color", value: [0, 0.5, 1] };
	expect(JSON.parse(a.stdout.toString())).toEqual({
		version: 1,
		tokens: {
			ink,
			"semantic.text": ink,
			"semantic.gap": { type: "dimension", value: 0.5, unit: "rem" },
		},
	});
});
test("no partial output for ambiguous or oversized input", () => {
	for (const [format, input, reason] of [
		["dtcg", '{"a":{},"\\u0061":{}}', "duplicate"],
		["kdl", "alias a a", "cycle"],
		["kdl", " ".repeat(1048577), "limit"],
		["csv", source, "format"],
	]) {
		const result = exportTokens(format, input);
		expect(result.exitCode).toBe(2);
		expect(result.stderr.toString()).toContain(reason);
		expect(result.stdout.length).toBe(0);
	}
});
