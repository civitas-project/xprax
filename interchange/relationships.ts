import type atlas from "../fixtures/atlas.json";
import oracle from "../fixtures/atlas-oracle.json";
import { confirmationChecks } from "../specification/records";

const cases = {
	"CONF-01": ["C01", "C07"],
	"CONF-02": ["C02"],
	"CONF-03": ["C03"],
	"CONF-04": ["C04", "C05", "C06"],
	"CONF-05": ["C08"],
};
type Row = unknown[];
/** Rows are [case, element id, action, visible, state, attempt, effect count, feedback]. */
function comparable(row: Row | undefined) {
	return Array.isArray(row) && row.length === 8 && typeof row[0] === "string";
}
function group(rows: Row[]) {
	const map = new Map<string, Row[]>();
	for (const row of rows) {
		if (!Array.isArray(row) || typeof row[0] !== "string") continue;
		const list = map.get(row[0]) ?? [];
		list.push(row);
		map.set(row[0], list);
	}
	return map;
}
export function analyse(
	model: typeof atlas,
	rows: unknown[][],
	fallback: boolean,
	evidence: string,
) {
	const { trigger, actions, feedback, id } = model;
	const cancel = actions.find((a) => a.id === model.initialFocus);
	const graph = {
		"CONF-01": trigger.opens === id ? null : [trigger.id, trigger.opens],
		"CONF-02":
			cancel?.effect === "dismiss"
				? null
				: [model.initialFocus, cancel?.effect ?? "missing"],
		"CONF-03":
			"submit" in model.transitions.pending ? [id, "pending", "submit"] : null,
		"CONF-04":
			feedback.operation === id ? null : [feedback.id, feedback.operation],
		"CONF-05": null,
	};
	const actual = group(Array.isArray(rows) ? rows : []);
	const expected = group(oracle as Row[]);
	const findings = [];
	for (const rule of Object.keys(cases) as (keyof typeof cases)[]) {
		let mismatch:
			| { actual: Row | undefined; expected: Row | undefined }
			| undefined;
		for (const scenario of cases[rule]) {
			const observed = actual.get(scenario) ?? [];
			const required = expected.get(scenario) ?? [];
			for (let i = 0; i < Math.max(observed.length, required.length); i++)
				if (
					!comparable(observed[i]) ||
					JSON.stringify(observed[i]) !== JSON.stringify(required[i])
				) {
					mismatch = { actual: observed[i], expected: required[i] };
					break;
				}
			if (mismatch) break;
		}
		const path = graph[rule];
		if (!path && !mismatch && (rule !== "CONF-05" || fallback)) continue;
		const row = mismatch?.actual;
		const kind = path
			? "predicted"
			: mismatch
				? !row || !comparable(row)
					? "incomplete"
					: "observed"
				: "observed";
		findings.push({
			rule,
			version: "1",
			kind,
			affected: path ?? [id, String(mismatch?.expected?.[1] ?? trigger.id)],
			expected: confirmationChecks[rule],
			observed:
				path ??
				row ??
				(mismatch ? "missing" : rule === "CONF-05" ? "focus lost" : "missing"),
			path: path ?? cases[rule],
			severity:
				rule === "CONF-05"
					? "Focus loss prevents keyboard recovery"
					: "Incorrect consent or effect attribution",
			evidence,
			limitations: "Atlas mock only",
		});
	}
	return findings;
}
