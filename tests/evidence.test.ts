import { expect, test } from "bun:test";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { assess, cases, latest, publish, start } from "../tools/evidence";

const inputs = {
	artifact: "html",
	source: "abc",
	checker: "1",
	rules: JSON.stringify([{ id: "name", version: "1" }]),
};
const rows = cases.map(({ id }) => ({
	id,
	status: "pass",
	outcome: "observed",
	runtime: "1",
}));
const run = { version: 2, target: "dialog", run: 1, inputs, rows, code: 0 };
test("failed publication removes staging file and permits retry", () => {
	const dir = mkdtempSync(`${tmpdir()}/publish-`);
	try {
		mkdirSync(`${dir}/run.json`);
		expect(() => publish(dir, run)).toThrow();
		expect(readdirSync(dir)).toEqual(["run.json"]);
		rmSync(`${dir}/run.json`, { recursive: true });
		publish(dir, run);
	} finally {
		rmSync(dir, { recursive: true });
	}
});
test("corrupted UTF-8 cannot supply a passing observation", () => {
	const root = mkdtempSync(`${tmpdir()}/run-`);
	try {
		mkdirSync(`${root}/1`);
		const bytes = Buffer.from(JSON.stringify(run));
		bytes[bytes.indexOf("observed")] = 255;
		writeFileSync(`${root}/1/run.json`, bytes);
		expect(latest(root, inputs).diagnostic).toBe("invalid evidence");
	} finally {
		rmSync(root, { recursive: true });
	}
});
test("requires each host and scenario; pure operation runs once", () => {
	expect(assess(run, 1, inputs).exit).toBe(0);
	expect(cases.filter((c) => c.host === "bun")).toHaveLength(1);
	expect(assess({ ...run, rows: rows.slice(1) }, 1, inputs).exit).toBe(2);
	expect(assess({ ...run, rows: [] }, 1, inputs, []).exit).toBe(2);
	for (const key of ["rules", "source", "checker", "artifact"])
		expect(assess(run, 1, { ...inputs, [key]: "changed" }).diagnostic).toBe(
			"stale inputs",
		);
});
test("failure survives missing case, conflicts and malformed rows rejected", () => {
	const fail = { ...rows[3], status: "fail" };
	const remaining = rows.slice(1).filter((r) => r.id !== fail.id);
	for (const partial of [
		[fail, ...remaining],
		[...remaining, fail],
	]) {
		const result = assess({ ...run, rows: partial, code: 1 }, 1, inputs);
		expect(result.exit).toBe(1);
		expect(result.evidence).toHaveLength(rows.length - 1);
	}
	for (const bad of [
		fail,
		{ ...fail, status: "blocked" },
		null,
		{ ...fail, id: "unknown" },
	])
		expect(assess({ ...run, rows: [...rows, bad] }, 1, inputs).diagnostic).toBe(
			"invalid evidence",
		);
	expect(assess({ ...run, code: 1 }, 1, inputs).exit).toBe(2);
});
test("blocked host needs a reason and cannot count as tested", () => {
	const blocked = rows.map((row) =>
		row.id.includes("/webkit/")
			? { ...row, status: "blocked", reason: "missing engine" }
			: row,
	);
	const result = assess({ ...run, rows: blocked }, 1, inputs);
	expect(result.exit).toBe(2);
	expect(
		result.evidence.filter(
			(r) => r.environment.includes("webkit") && r.status === "pass",
		),
	).toHaveLength(0);
	expect(
		result.evidence.filter(
			(r) => r.environment.includes("firefox") && r.status === "pass",
		),
	).toHaveLength(18);
	for (const status of ["blocked", "not-applicable"])
		expect(
			assess({ ...run, rows: [{ ...rows[0], status }] }, 1, inputs).diagnostic,
		).toBe("invalid evidence");
	expect(
		assess(run, 1, { ...inputs, rules: inputs.rules.replace("1", "2") }).exit,
	).toBe(2);
});
test("latest pending run masks success; replay cannot restore it", () => {
	const root = mkdtempSync(`${tmpdir()}/xprax-`);
	try {
		const first = start(root);
		expect(() => start(root)).toThrow();
		publish(first.dir, run);
		first.release();
		expect(latest(root, inputs).exit).toBe(0);
		const second = start(root);
		expect(latest(root, inputs).diagnostic).toBe("pending or interrupted");
		publish(second.dir, run);
		second.release();
		expect(latest(root, inputs).exit).toBe(2);
		expect(Bun.file(`${first.dir}/run.json`).size).toBeGreaterThan(0);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
