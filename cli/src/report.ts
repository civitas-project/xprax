import type { EvaluationResult } from "./contract";

function label(exit: number) {
	return exit === 0 ? "PASS" : exit === 1 ? "FAIL" : "INCOMPLETE";
}

export function human(result: EvaluationResult) {
	const lines = [`xprax check · ${result.profile} · ${result.source.root}`];
	for (const project of result.projects) {
		lines.push(
			"",
			`${project.kind} ${project.id} · ${label(project.exit)} · ${project.summary.checked} checked`,
		);
		for (const finding of project.findings) {
			const observed = finding.observed as {
				text?: string;
				surface?: string;
				ratio?: number;
			};
			const expected = finding.expected as { minimum?: number };
			lines.push(
				`  FAIL ${finding.ruleId} ${finding.source.file}:${finding.source.line ?? 1}:${finding.source.column ?? 1}`,
				`       ${observed.text} on ${observed.surface} = ${observed.ratio?.toFixed(2)}:1 < ${expected.minimum}:1`,
				`       ${finding.message}`,
				`       ${finding.verification}`,
			);
		}
		for (const gap of project.gaps)
			lines.push(
				`  GAP  ${gap.summary}${gap.source ? ` (${gap.source.file}:${gap.source.line ?? 1})` : ""}`,
			);
	}
	lines.push(
		"",
		`${result.summary.findings} finding(s), ${result.summary.gaps} gap(s), exit ${result.exit}`,
	);
	return lines.join("\n");
}
