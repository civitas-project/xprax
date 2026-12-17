import { expect, test } from "bun:test";
import oracle from "../fixtures/atlas-oracle.json";

const record = {
	host: "chromium",
	run: "current",
	digest: "abc",
	details: { fallback: true },
	rows: oracle,
};

test("valid host evidence is evaluated once and passes", async () => {
	const { inspect } = await import("../tools/confirmation");
	const review = inspect(record, "chromium", "current", "abc");
	expect(review.status).toBe("pass");
	expect(review.exit).toBe(0);
	expect(review.findings).toEqual([]);
	expect(review.gaps).toEqual([]);
});

test("rejected records exit 2 with a specific gap and no findings", async () => {
	const { inspect } = await import("../tools/confirmation");
	const review = (data: unknown) => inspect(data, "chromium", "current", "abc");
	for (const [change, gaps] of [
		[{ run: "old" }, undefined],
		[{ host: "dialog" }, undefined],
		[{ digest: "changed" }, undefined],
		[{ rows: [] }, undefined],
		[{ rows: "not rows" }, undefined],
		[{ rows: [["C01"]] }, undefined],
		[{ error: "interrupted" }, undefined],
		[{ details: null }, ["CONF-05"]],
		[{ details: {} }, ["CONF-05"]],
		[{ details: { fallback: "yes" } }, ["CONF-05"]],
		[{ rows: oracle.slice(0, -1) }, ["CONF-05"]],
	] as const) {
		const result = review({ ...record, ...change });
		expect(result.status).toBe("blocked");
		expect(result.exit).toBe(2);
		expect(result.findings.filter((f) => f.kind !== "incomplete")).toEqual([]);
		if (gaps) expect(result.gaps).toEqual([...gaps]);
		else expect(result.gaps.length).toBe(5);
	}
	expect(review(null).status).toBe("blocked");
});

test("correct rows with explicit fallback false fail CONF-05", async () => {
	const { inspect } = await import("../tools/confirmation");
	const result = inspect(
		{ ...record, details: { fallback: false } },
		"chromium",
		"current",
		"abc",
	);
	expect(result.status).toBe("fail");
	expect(result.exit).toBe(1);
	expect(result.findings.map((f) => f.rule)).toEqual(["CONF-05"]);
});

test("aggregate keeps fresh outcomes and excludes stale records", async () => {
	const { aggregate, inspect } = await import("../tools/confirmation");
	const defective = structuredClone(oracle);
	defective[3][6] = 9;
	const fresh = inspect(record, "chromium", "current", "abc");
	const stale = inspect(
		{ ...record, host: "firefox", run: "old", rows: defective },
		"firefox",
		"current",
		"abc",
	);
	const missing = inspect(null, "webkit", "current", "abc");
	const clean = aggregate([fresh, stale]);
	expect(clean.exit).toBe(2);
	expect(clean.findings).toEqual([]);
	expect(clean.gaps.length).toBe(5);
	const violated = aggregate([
		inspect({ ...record, rows: defective }, "chromium", "current", "abc"),
		missing,
	]);
	expect(violated.exit).toBe(1);
	expect(violated.findings.map((f) => f.rule)).toEqual(["CONF-03"]);
	expect(violated.gaps.length).toBe(5);
	expect(aggregate([fresh, { ...fresh, host: "firefox" }]).exit).toBe(0);
});
