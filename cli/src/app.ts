import { randomUUID } from "node:crypto";
import { cpus } from "node:os";
import { resolve } from "node:path";
import {
	type EvaluationResult,
	type Finding,
	type Gap,
	schemaVersion,
	type Target,
	type TargetResult,
} from "./contract";
import { discover, readConfig } from "./discover";
import { evaluateFact, textContrastRule } from "./evaluate";
import { mapPool } from "./pool";
import { type AdapterRegistry, defaultRegistry } from "./registry";
import type { Session } from "./session";

export type CheckOptions = {
	root: string;
	target?: string;
	runId?: string;
	registry?: AdapterRegistry;
	profile?: string;
	session?: Session;
	lowResource?: boolean;
	/** Receives records while evaluation is still running. */
	emit?: (event: CheckEvent) => void;
};

export type CheckEvent =
	| { type: "started"; target: string; root: string }
	| { type: "finding"; finding: Finding }
	| { type: "gap"; gap: Gap }
	| { type: "progress"; phase: string; checked?: number };

function unsupported(target: Target): TargetResult {
	return {
		id: target.id,
		kind: "unsupported",
		root: target.root,
		files: target.files,
		profile: "static",
		findings: [],
		gaps: [
			{
				id: `unsupported:${target.id}`,
				target: target.id,
				kind: "unsupported",
				summary: target.reason ?? "Unsupported project",
				verification: "Add a static entry point or a framework adapter.",
			},
		],
		summary: { checked: 0, findings: 0, gaps: 1 },
		exit: 2,
	};
}

async function evaluateTarget(
	target: Target,
	options: CheckOptions,
	registry: AdapterRegistry,
	scope: string,
): Promise<TargetResult> {
	if (target.kind === "unsupported") return unsupported(target);
	const adapter = registry.select(target);
	if (!adapter)
		return {
			id: target.id,
			kind: target.kind,
			root: target.root,
			files: target.files,
			profile: "static",
			findings: [],
			gaps: [
				{
					id: `adapter:${target.id}`,
					target: target.id,
					kind: "unsupported",
					summary: `No adapter for ${target.kind} at contract ${schemaVersion}`,
				},
			],
			summary: { checked: 0, findings: 0, gaps: 1 },
			exit: 2,
		};
	try {
		const adapterScope = `${adapter.id}@${adapter.version}|${scope}`;
		let extracted = options.session?.lookup(target, adapterScope);
		if (!extracted) {
			extracted = await adapter.extract(target);
			options.session?.store(target, adapterScope, extracted);
		}
		const findings = extracted.facts
			.map(evaluateFact)
			.filter((finding): finding is Finding => Boolean(finding));
		const gaps: Gap[] = [...extracted.gaps];
		return {
			id: target.id,
			kind: target.kind,
			root: target.root,
			files: target.files,
			inputs: extracted.inputs,
			profile: options.profile ?? "static",
			findings,
			gaps,
			summary: {
				checked: extracted.checked,
				findings: findings.length,
				gaps: gaps.length,
			},
			exit: findings.length ? 1 : gaps.length ? 2 : 0,
		};
	} catch (error) {
		return {
			id: target.id,
			kind: target.kind,
			root: target.root,
			files: target.files,
			profile: "static",
			findings: [],
			gaps: [
				{
					id: `adapter:${target.id}`,
					target: target.id,
					kind: "unsupported",
					summary: `Adapter ${adapter.id} failed: ${error instanceof Error ? error.message : String(error)}`,
				},
			],
			summary: { checked: 0, findings: 0, gaps: 1 },
			exit: 2,
		};
	}
}

export async function checkProject(
	options: CheckOptions,
): Promise<EvaluationResult> {
	const root = resolve(options.root);
	const runId =
		options.runId ??
		`run-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
	const config = readConfig(root);
	const discovery = discover(root, { target: options.target, config });
	const registry = options.registry ?? defaultRegistry();
	const scope = `${JSON.stringify(config ?? null)}|rule:${textContrastRule.version}`;
	const limit = options.lowResource ? 1 : Math.min(4, cpus().length || 1);
	options.emit?.({ type: "started", target: options.target ?? "all", root });
	for (const gap of discovery.gaps) options.emit?.({ type: "gap", gap });
	// Emission stays in target order even when extraction runs concurrently.
	const queued = new Map<number, CheckEvent[]>();
	let next = 0;
	const flush = () => {
		while (queued.has(next)) {
			for (const event of queued.get(next) ?? []) options.emit?.(event);
			queued.delete(next);
			next++;
		}
	};
	const projects = await mapPool(
		discovery.targets,
		limit,
		async (target, index): Promise<TargetResult> => {
			const project = await evaluateTarget(target, options, registry, scope);
			queued.set(index, [
				...project.findings.map(
					(finding): CheckEvent => ({ type: "finding", finding }),
				),
				...project.gaps.map((gap): CheckEvent => ({ type: "gap", gap })),
			]);
			flush();
			return project;
		},
	);
	const gaps: Gap[] = [
		...discovery.gaps,
		...projects.flatMap((project) => project.gaps),
	];
	if (!projects.length)
		gaps.push({
			id: "discovery:none",
			target: "discovery",
			kind: "unsupported",
			summary: `No supported project found under ${root}. Add an HTML file or pubspec.yaml, or pass --target.`,
			verification: "Create a supported project or select one with --target.",
		});
	const findings = projects.flatMap((project) => project.findings);
	const checked = projects.reduce(
		(sum, project) => sum + project.summary.checked,
		0,
	);
	if (projects.length && checked === 0 && !findings.length && !gaps.length)
		gaps.push({
			id: "coverage:none",
			target: "all",
			kind: "missing-evidence",
			summary: "No applicable text was found; nothing could be checked.",
			verification: "Add visible text with a resolvable background.",
		});
	// Discovery-level gaps that depend on the final project list.
	const discoveryGaps = gaps.slice(discovery.gaps.length);
	for (const gap of discoveryGaps) options.emit?.({ type: "gap", gap });
	options.emit?.({ type: "progress", phase: "evaluated", checked });
	return {
		schemaVersion,
		run: { id: runId, target: options.target },
		target: options.target ?? "all",
		source: {
			root,
			files: projects.flatMap((project) => project.files),
		},
		profile: options.profile ?? "static",
		findings,
		gaps,
		projects,
		limitations: [
			"Static source only: no browser layout, cascade layers, media queries, pseudo-classes or runtime state.",
			"External stylesheets and web fonts are not fetched.",
			"Colors with alpha or gradients are reported as gaps, never guessed.",
		],
		summary: {
			projects: projects.length,
			checked,
			findings: findings.length,
			gaps: gaps.length,
		},
		exit: findings.length ? 1 : gaps.length ? 2 : 0,
	};
}
