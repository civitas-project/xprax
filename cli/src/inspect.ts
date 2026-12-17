import type { EvaluationResult } from "./contract";

export type Explanation = {
	reference: string;
	rule: { id: string; version: string; standard?: string };
	location: { file: string; line?: number; column?: number; element?: string };
	certainty: string;
	observed: unknown;
	expected: unknown;
	cause: { confidence: string; summary: string };
	consequence: string;
	verification: string;
	gaps: { id: string; summary: string; verification?: string }[];
};

export function explain(
	result: EvaluationResult,
	reference: string,
): Explanation | { ambiguous: string[] } | undefined {
	const matches = result.findings.filter(
		(finding) =>
			finding.id === reference ||
			finding.id.startsWith(reference) ||
			finding.ruleId === reference,
	);
	if (matches.length > 1)
		return { ambiguous: matches.map((match) => match.id) };
	const finding = matches[0];
	if (!finding) return undefined;
	return {
		reference: finding.id,
		rule: {
			id: finding.ruleId,
			version: finding.ruleVersion,
			standard: (finding.expected as { standard?: string }).standard,
		},
		location: finding.source,
		certainty: finding.certainty,
		observed: finding.observed,
		expected: finding.expected,
		cause: finding.cause,
		consequence: finding.consequence,
		verification: finding.verification,
		gaps: result.gaps
			.filter((gap) => !gap.target || gap.target === finding.target)
			.map(({ id, summary, verification }) => ({
				id,
				summary,
				verification,
			})),
	};
}

export function explainText(explanation: Explanation) {
	const observed = explanation.observed as Record<string, unknown>;
	return [
		`${explanation.reference}`,
		`  rule        ${explanation.rule.id} v${explanation.rule.version}${explanation.rule.standard ? ` (${explanation.rule.standard})` : ""}`,
		`  location    ${explanation.location.file}:${explanation.location.line ?? 1}:${explanation.location.column ?? 1}${explanation.location.element ? ` · ${explanation.location.element}` : ""}`,
		`  certainty   ${explanation.certainty}`,
		`  observed    ${Object.entries(observed)
			.map(([key, value]) => `${key}=${value}`)
			.join(" ")}`,
		`  cause       ${explanation.cause.confidence}: ${explanation.cause.summary}`,
		`  consequence ${explanation.consequence}`,
		`  verify      ${explanation.verification}`,
		...explanation.gaps.map(
			(gap) =>
				`  gap         ${gap.summary}${gap.verification ? ` · ${gap.verification}` : ""}`,
		),
	].join("\n");
}
