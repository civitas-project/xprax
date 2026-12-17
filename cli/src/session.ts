import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { AdapterResult, Target } from "./contract";

type Entry = {
	inputs: { path: string; hash: string }[];
	result: AdapterResult;
};
type Hashes = Map<string, string | undefined>;
export type Session = {
	lookup(target: Target, scope: string): AdapterResult | undefined;
	store(target: Target, scope: string, result: AdapterResult): void;
	stats(): { hits: number; misses: number; entries: number };
	clear(): void;
};
function digest(path: string) {
	try {
		return createHash("sha256").update(readFileSync(path)).digest("hex");
	} catch {
		return undefined;
	}
}
function hashes(paths: string[]): Hashes {
	return new Map(paths.map((path) => [path, digest(path)]));
}
function base(target: Target, scope: string) {
	return createHash("sha256")
		.update(
			`${scope}\0${target.kind}\0${target.root}\0${[...target.files].sort().join("\0")}`,
		)
		.digest("hex");
}

/**
 * In-memory per-session cache of static extraction only. Entries hold the exact
 * inputs the adapter read and their content hashes; any changed, removed or
 * newly listed input misses. Runtime or widget-host evidence is never cached,
 * so an old observation cannot become current.
 */
export function createSession(): Session {
	const entries = new Map<string, Entry>();
	const pending = new Map<string, Hashes>();
	let hits = 0;
	let misses = 0;
	return {
		lookup(target, scope) {
			const id = base(target, scope);
			const entry = entries.get(id);
			if (entry?.inputs.every((input) => digest(input.path) === input.hash)) {
				hits++;
				pending.delete(id);
				return entry.result;
			}
			entries.delete(id);
			misses++;
			// Remember what was on disk when extraction starts. If any of it
			// changes before store(), the extraction is stale and is dropped.
			pending.set(id, hashes(target.files));
			return undefined;
		},
		store(target, scope, result) {
			const id = base(target, scope);
			const before = pending.get(id);
			pending.delete(id);
			if (before)
				for (const [path, hash] of before) if (digest(path) !== hash) return;
			const inputs = (result.inputs ?? target.files).map((path) => ({
				path,
				hash: digest(path) ?? "",
			}));
			entries.set(id, { inputs, result });
		},
		stats: () => ({ hits, misses, entries: entries.size }),
		clear() {
			entries.clear();
			pending.clear();
		},
	};
}
