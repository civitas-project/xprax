import { createHash } from "node:crypto";
import {
	chmodSync,
	lstatSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { checkProject } from "./app";
import type { EvaluationResult, Finding } from "./contract";
import { suggestForeground } from "./evaluate";

export type FixPlan = {
	finding: string;
	root: string;
	file: string;
	display: string;
	start: number;
	end: number;
	before: string;
	after: string;
	digest: string;
	line: number;
	source: string;
};
export type Refusal = { finding: string; reason: string };

function digest(text: string) {
	return createHash("sha256").update(text).digest("hex");
}
function inside(root: string, path: string) {
	const base = realpathSync(root);
	const real = realpathSync(path);
	return real === base || real.startsWith(`${base}/`);
}
function observed(finding: Finding) {
	return finding.observed as { text: string; surface: string };
}
function minimum(finding: Finding) {
	return (finding.expected as { minimum: number }).minimum;
}

export function planFixes(
	result: EvaluationResult,
	root: string,
): { plans: FixPlan[]; refused: Refusal[] } {
	const plans: FixPlan[] = [];
	const refused: Refusal[] = [];
	for (const finding of result.findings) {
		const repair = finding.repair;
		if (!repair) {
			refused.push({
				finding: finding.id,
				reason: "not a directly authored foreground literal",
			});
			continue;
		}
		const file = resolve(root, finding.source.file);
		try {
			if (lstatSync(file).isSymbolicLink()) throw Error("symlinked source");
			if (!inside(root, file)) throw Error("path escapes the project root");
		} catch (error) {
			refused.push({
				finding: finding.id,
				reason: error instanceof Error ? error.message : String(error),
			});
			continue;
		}
		const source = readFileSync(file, "utf8");
		if (
			repair.start < 0 ||
			repair.end > source.length ||
			source.slice(repair.start, repair.end) !== repair.before
		) {
			refused.push({ finding: finding.id, reason: "stale source range" });
			continue;
		}
		if (source.split(repair.before).length - 1 !== 1) {
			refused.push({
				finding: finding.id,
				reason: "literal is shared or ambiguous in this file",
			});
			continue;
		}
		if (
			plans.some(
				(plan) =>
					plan.file === file &&
					repair.start < plan.end &&
					plan.start < repair.end,
			)
		) {
			refused.push({
				finding: finding.id,
				reason: "conflicting edit for the same source range",
			});
			continue;
		}
		const after = suggestForeground(
			observed(finding).text,
			observed(finding).surface,
			minimum(finding),
		);
		plans.push({
			finding: finding.id,
			root,
			file,
			display: finding.source.file,
			start: repair.start,
			end: repair.end,
			before: repair.before,
			after,
			digest: digest(source),
			line: finding.source.line ?? 1,
			source,
		});
	}
	return { plans, refused };
}

export function planDiff(plan: FixPlan) {
	const lineStart = plan.source.lastIndexOf("\n", plan.start - 1) + 1;
	const lineEnd = plan.source.indexOf("\n", plan.end);
	const end = lineEnd < 0 ? plan.source.length : lineEnd;
	const oldLine = plan.source.slice(lineStart, end);
	const newLine =
		plan.source.slice(lineStart, plan.start) +
		plan.after +
		plan.source.slice(plan.end, end);
	return `--- a/${plan.display}\n+++ b/${plan.display}\n@@ -${plan.line},1 +${plan.line},1 @@\n-${oldLine}\n+${newLine}\n`;
}

export function applyPlan(plan: FixPlan): {
	applied: boolean;
	reason?: string;
} {
	let source: string;
	try {
		if (lstatSync(plan.file).isSymbolicLink())
			return { applied: false, reason: "source became a symlink" };
		if (!inside(plan.root, plan.file))
			return { applied: false, reason: "path escapes the project root" };
		source = readFileSync(plan.file, "utf8");
	} catch (error) {
		return {
			applied: false,
			reason: error instanceof Error ? error.message : String(error),
		};
	}
	if (digest(source) !== plan.digest)
		return { applied: false, reason: "source changed since the plan" };
	if (source.slice(plan.start, plan.end) !== plan.before)
		return {
			applied: false,
			reason: "range no longer holds the expected text",
		};
	if (source.split(plan.before).length - 1 !== 1)
		return { applied: false, reason: "literal is no longer unique" };
	const next =
		source.slice(0, plan.start) + plan.after + source.slice(plan.end);
	if (next === source) return { applied: false, reason: "no change" };
	const mode = statSync(plan.file).mode;
	const temporary = `${plan.file}.xprax-${process.pid}.tmp`;
	try {
		writeFileSync(temporary, next, { mode });
		chmodSync(temporary, mode);
		renameSync(temporary, plan.file);
	} catch (error) {
		rmSync(temporary, { force: true });
		return {
			applied: false,
			reason: error instanceof Error ? error.message : String(error),
		};
	}
	return { applied: true };
}

export async function fixProject(options: {
	root: string;
	apply: boolean;
	runId?: string;
}) {
	const before = await checkProject({
		root: options.root,
		runId: options.runId,
	});
	const { plans, refused } = planFixes(before, options.root);
	if (!options.apply)
		return {
			mode: "preview" as const,
			exit: plans.length || !before.findings.length ? 0 : 2,
			plans,
			refused,
			applied: [],
			result: before,
		};
	const applied = plans.map((plan) => ({
		finding: plan.finding,
		...applyPlan(plan),
	}));
	const result = await checkProject({ root: options.root });
	return {
		mode: "apply" as const,
		exit: result.exit,
		plans,
		refused,
		applied,
		result,
	};
}
