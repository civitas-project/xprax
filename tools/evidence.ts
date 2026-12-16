import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { context } from "../packages/context";
import type { Evidence } from "../specification/records";
import { lockDirectory, replaceFile } from "./lock";

function required(
	id: string,
	requirementId: string,
	host: string,
	theme: string,
	suite = "example",
) {
	return {
		id: `${id}/${host}/${theme}`,
		requirementId,
		host,
		theme,
		provenance: `tests/${suite}.test.ts`,
	};
}
export const cases = [
	required("retry", "confirm", "bun", "none", "operation"),
	required("isolated", "theme", "chromium", "default"),
	required("restore", "return", "chromium", "default"),
	...["chromium", "firefox", "webkit"].flatMap((host) =>
		["light", "dark"].flatMap((theme) => [
			required("initial-axe", "theme", host, theme),
			...["name", "contain", "theme", "return", "confirm"].map((id) =>
				required(id, id, host, theme),
			),
			required("fallback", "return", host, theme),
			...["index", "studio"].map((file) =>
				required(file, "theme", host, theme, "solid"),
			),
		]),
	),
];
export type Inputs = {
	artifact: string;
	source: string;
	checker: string;
	rules: string;
};
export function gap(artifact: string, diagnostic: string) {
	return { ...context("dialog", [], artifact), artifact, diagnostic, exit: 2 };
}
function record(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}
function text(value: unknown): value is string {
	return typeof value === "string" && !!value.trim();
}
export function assess(
	value: unknown,
	run: number,
	inputs: Inputs,
	expected = cases,
) {
	const { artifact } = inputs;
	const invalid = () => gap(artifact, "invalid evidence");
	if (
		!record(value) ||
		value.version !== 2 ||
		value.target !== "dialog" ||
		value.run !== run ||
		!Array.isArray(value.rows) ||
		!Number.isInteger(value.code) ||
		Object.keys(value).length !== 6
	)
		return invalid();
	if (!isDeepStrictEqual(value.inputs, inputs))
		return gap(artifact, "stale inputs");
	const missing = new Map(expected.map((c) => [c.id, c]));
	const evidence: Evidence[] = [];
	for (const row of value.rows) {
		if (
			!record(row) ||
			!text(row.id) ||
			!text(row.runtime) ||
			!text(row.outcome) ||
			!text(row.status) ||
			Object.keys(row).some(
				(k) => !["id", "runtime", "outcome", "status", "reason"].includes(k),
			)
		)
			return invalid();
		const c = missing.get(row.id);
		if (!c) return invalid();
		missing.delete(row.id);
		evidence.push({
			version: "1",
			requirementId: c.requirementId,
			scenario: c.id,
			artifact,
			environment: `${process.platform} ${process.arch} ${c.host} ${row.runtime} ${c.theme}`,
			provenance: `${c.provenance} run ${run} checker ${inputs.checker}`,
			outcome: row.outcome,
			status: row.status as Evidence["status"],
			...("reason" in row ? { reason: row.reason as string } : {}),
		});
	}
	try {
		const result = context("dialog", evidence, artifact);
		const absent = new Set([...missing.values()].map((c) => c.requirementId));
		const gaps = result.obligations
			.map((r) => r.id)
			.filter((id) => result.gaps.includes(id) || absent.has(id));
		const diagnostic =
			result.exit === 1
				? "verified failure"
				: evidence.some((r) => r.status === "blocked")
					? "unavailable prerequisite"
					: !expected.length || missing.size || gaps.length
						? "incomplete coverage"
						: value.code !== 0
							? "suite unsuccessful"
							: "complete";
		return {
			...result,
			artifact,
			gaps,
			diagnostic,
			exit: result.exit === 1 ? 1 : diagnostic === "complete" ? 0 : 2,
		};
	} catch {
		return invalid();
	}
}
function newest(root: string) {
	return existsSync(root)
		? Math.max(
				0,
				...readdirSync(root)
					.filter((n) => /^[1-9]\d*$/.test(n))
					.map(Number),
			)
		: 0;
}
export function start(root: string) {
	mkdirSync(root, { recursive: true });
	const release = lockDirectory(root);
	try {
		const run = newest(root) + 1,
			dir = `${root}/${run}`;
		mkdirSync(dir);
		return { run, dir, release };
	} catch (error) {
		release();
		throw error;
	}
}
export function publish(dir: string, value: unknown) {
	replaceFile(
		`${dir}/run.tmp`,
		`${dir}/run.json`,
		JSON.stringify(value, null, 2),
	);
}
export function latest(root: string, inputs: Inputs) {
	try {
		const run = newest(root),
			file = `${root}/${run}/run.json`;
		if (!run) return gap(inputs.artifact, "no current run");
		if (!existsSync(file))
			return gap(inputs.artifact, "pending or interrupted");
		const decoder = new TextDecoder("utf-8", { fatal: true });
		return assess(JSON.parse(decoder.decode(readFileSync(file))), run, inputs);
	} catch {
		return gap(inputs.artifact, "invalid evidence");
	}
}
