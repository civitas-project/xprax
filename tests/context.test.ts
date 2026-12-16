import { expect, test } from "bun:test";
import { context } from "../packages/context";
import { concepts, rules, validate } from "../specification/records";

const row = {
	version: "1",
	requirementId: "name",
	artifact: "demo",
	scenario: "open",
	environment: "test",
	outcome: "named",
	status: "pass",
	provenance: "fixture",
};
test("CLI binds checks to standalone Solid HTML", async () => {
	const file = "artifacts/solid/index.html";
	const proc = Bun.spawnSync(["bun", "tools/cli.ts", "check", "dialog"]);
	expect(JSON.parse(proc.stdout.toString()).artifact).toBe(
		`${file}:${Bun.SHA256.hash(await Bun.file(file).bytes(), "hex")}`,
	);
});
test("registry and strict records", () => {
	expect(new Set(concepts).size).toBe(20);
	validate(rules, [row, { ...row, status: "blocked", reason: "missing host" }]);
	for (const change of [
		{ validation: "unknown" },
		{ source: "" },
		{ concepts: ["X"] },
		{ dependencies: ["missing"] },
		{ extra: true },
		{ applicability: " " },
	])
		expect(() => validate([{ ...rules[0], ...change }], [])).toThrow();
	expect(() => validate([...rules, rules[0]], [])).toThrow();
	for (const change of [
		{ requirementId: "bad" },
		{ status: "blocked" },
		{ status: "not-applicable" },
		{ status: "ok" },
		{ provenance: "" },
		{ extra: true },
	])
		expect(() => validate(rules, [{ ...row, ...change }])).toThrow();
});
test("dialog closure and evidence precedence", () => {
	const empty = context("dialog", []);
	expect(empty.gaps).toEqual(["name", "contain", "return", "theme", "confirm"]);
	expect(empty.exit).toBe(2);
	expect(empty.definitions.map((d) => d.id)).toEqual(["A3", "S5"]);
	expect(() => context("other", [])).toThrow("Unknown");
	const rows = rules.map((r) => ({ ...row, requirementId: r.id }));
	expect(context("dialog", rows).exit).toBe(0);
	expect(context("dialog", rows, "new-build").exit).toBe(2);
	expect(context("dialog", rows, "demo").exit).toBe(0);
	expect(
		context("dialog", [{ ...row, status: "fail" }], "new-build").exit,
	).toBe(1);
	expect(context("dialog", [...rows, { ...row, status: "fail" }]).exit).toBe(1);
	expect(
		context("dialog", [...rows, { ...row, status: "blocked", reason: "host" }])
			.exit,
	).toBe(2);
	expect(context("dialog", rows)).toEqual(
		context("dialog", rows.slice().reverse()),
	);
});
test("Dialog cites exact RC3 definitions and all registry IDs match source", async () => {
	const source = await Bun.file(
		"artifacts/XPRAX-rc3/01_SPECIFICATION.md",
	).text();
	const result = context("dialog", []);
	expect(result.provenance).toContain("0.1.0-rc3");
	expect(result.provenance).toContain(
		new Bun.CryptoHasher("sha256").update(source).digest("hex"),
	);
	expect([...source.matchAll(/^\| ([HIASN]\d) \|/gm)].map((m) => m[1])).toEqual(
		concepts,
	);
	for (const d of result.definitions) {
		const row = source
			.split("\n")
			.find((line) => line.startsWith(`| ${d.id} |`));
		expect(d).toMatchObject({
			label: row?.split("|")[2].trim(),
			definition: row?.split("|")[4].trim(),
		});
	}
});
