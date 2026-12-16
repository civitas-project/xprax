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
	const findings = [];
	for (const rule of Object.keys(cases) as (keyof typeof cases)[]) {
		const mismatch = oracle.findIndex(
			(row, i) =>
				cases[rule].includes(String(row[0])) &&
				JSON.stringify(row) !== JSON.stringify(rows[i]),
		);
		const path = graph[rule];
		if (!path && mismatch < 0 && (rule !== "CONF-05" || fallback)) continue;
		const row = rows[mismatch];
		findings.push({
			rule,
			version: "1",
			kind: path
				? "predicted"
				: mismatch >= 0 && !row
					? "incomplete"
					: "observed",
			affected: path ?? [id, String(oracle[mismatch]?.[1] ?? trigger.id)],
			expected: confirmationChecks[rule],
			observed: path ?? row ?? (mismatch < 0 ? "focus lost" : "missing"),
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
