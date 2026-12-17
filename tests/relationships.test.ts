import { expect, test } from "bun:test";
import model from "../fixtures/atlas.json";
import oracle from "../fixtures/atlas-oracle.json";
import { context } from "../packages/context";

test("confirmation needs its own evidence", () => {
	expect(context("confirmation", []).gaps).toHaveLength(5);
});
test("five isolated defects map to their relationship rules", async () => {
	const { analyse } = await import("../interchange/relationships");
	expect(analyse(model, oracle, true, "control")).toEqual([]);
	for (let i = 1; i <= 5; i++) {
		const data = structuredClone(model),
			rows = structuredClone(oracle);
		if (i === 1) data.trigger.opens = "missing";
		if (i === 2) {
			data.actions[0].effect = "submit";
			rows[1][6] = 1;
		}
		if (i === 3) rows[3][6] = 2;
		if (i === 4) data.feedback.operation = "other";
		const findings = analyse(data, rows, i !== 5, "seed");
		expect(findings.map((f) => String(f.rule))).toEqual([`CONF-0${i}`]);
	}
	expect(analyse(model, [], true, "empty").length).toBeGreaterThan(0);
});
test("a missing middle observation stays CONF-02", async () => {
	const { analyse } = await import("../interchange/relationships");
	const rows = oracle.filter((_, index) => index !== 1);
	const findings = analyse(model, rows, true, "control");
	expect(findings.map((f) => String(f.rule))).toEqual(["CONF-02"]);
	expect(findings[0].kind).toBe("incomplete");
});
test("repeated steps are compared in order", async () => {
	const { analyse } = await import("../interchange/relationships");
	const rows = structuredClone(oracle);
	rows[3][6] = 2;
	const findings = analyse(model, rows, true, "control");
	expect(findings.map((f) => String(f.rule))).toEqual(["CONF-03"]);
});
