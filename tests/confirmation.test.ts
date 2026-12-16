import { expect, test } from "bun:test";
import oracle from "../fixtures/atlas-oracle.json";

test("reject stale, missing, doubled and interrupted traces", async () => {
	const { inspect } = await import("../tools/confirmation");
	const record = {
		host: "chromium",
		run: "current",
		digest: "abc",
		details: { fallback: true },
		rows: oracle,
	};
	const review = (data: unknown) => inspect(data, "chromium", "current", "abc");
	expect(review(record).status).toBe("pass");
	for (const change of [
		{ run: "old" },
		{ host: "dialog" },
		{ digest: "changed" },
		{ rows: [] },
		{ error: "interrupted" },
		{ details: null },
	])
		expect(review({ ...record, ...change }).status).toBe("blocked");
	const rows = structuredClone(oracle);
	rows[3][6] = 2;
	expect(review({ ...record, rows }).findings[0].rule).toBe("CONF-03");
});
