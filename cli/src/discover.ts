import {
	type Dirent,
	existsSync,
	readdirSync,
	readFileSync,
	realpathSync,
	statSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";
import type { Gap, Target } from "./contract";

export const configFile = "xprax.json";
export const configSchemaVersion = 1;
export type XpraxConfig = {
	schemaVersion: typeof configSchemaVersion;
	targets?: ("web" | "flutter")[];
	exclude?: string[];
};

export class UsageError extends Error {}

const ignored = new Set([
	"node_modules",
	".git",
	"dist",
	"build",
	".dart_tool",
	".dart_tool",
	"styled-system",
	"coverage",
	".cache",
	".panda",
	"target",
]);
const maxDepth = 8;
const maxEntries = 20000;
const dynamicFrameworks = [
	"next",
	"nuxt",
	"@remix-run/dev",
	"react-scripts",
	"@angular/core",
	"gatsby",
	"svelte-kit",
];

export function readConfig(root: string): XpraxConfig | undefined {
	const file = join(root, configFile);
	if (!existsSync(file)) return undefined;
	let value: unknown;
	try {
		value = JSON.parse(readFileSync(file, "utf8"));
	} catch {
		throw new UsageError(`${configFile} is not valid JSON`);
	}
	if (!value || typeof value !== "object" || Array.isArray(value))
		throw new UsageError(`${configFile} must be an object`);
	const config = value as Record<string, unknown>;
	if (config.schemaVersion !== configSchemaVersion)
		throw new UsageError(
			`Unsupported ${configFile} schema version ${String(config.schemaVersion)}; expected ${configSchemaVersion}`,
		);
	const unknown = Object.keys(config).filter(
		(key) => !["schemaVersion", "targets", "exclude"].includes(key),
	);
	if (unknown.length)
		throw new UsageError(`Unknown ${configFile} keys: ${unknown.join(", ")}`);
	for (const key of ["targets", "exclude"] as const) {
		const value: unknown = config[key];
		if (value === undefined) continue;
		if (!Array.isArray(value) || value.some((item) => typeof item !== "string"))
			throw new UsageError(`${configFile} ${key} must be a string array`);
	}
	const targets: unknown = config.targets;
	if (
		Array.isArray(targets) &&
		targets.some((item) => item !== "web" && item !== "flutter")
	)
		throw new UsageError(`${configFile} targets must be web or flutter`);
	return config as XpraxConfig;
}

export function writeConfig(root: string, config: XpraxConfig) {
	const file = join(root, configFile);
	if (existsSync(file)) {
		readConfig(root);
		return { file, written: false };
	}
	Bun.write(file, `${JSON.stringify(config, null, 2)}\n`);
	return { file, written: true };
}

type Walk = {
	base: string;
	files: string[];
	gaps: Gap[];
};

function walk(base: string, exclude: string[]): Walk {
	const files: string[] = [];
	const gaps: Gap[] = [];
	const visited = new Set<string>();
	let count = 0;
	let stopped = false;
	function visit(dir: string, depth: number) {
		if (stopped) return;
		if (depth > maxDepth) {
			gaps.push({
				id: `depth:${relative(base, dir)}`,
				target: "discovery",
				kind: "unsupported",
				summary: `Directory depth limit ${maxDepth} reached at ${relative(base, dir)}`,
			});
			return;
		}
		let real: string;
		try {
			real = realpathSync(dir);
		} catch {
			gaps.push({
				id: `unreadable:${relative(base, dir)}`,
				target: "discovery",
				kind: "unreadable",
				summary: `Cannot read ${relative(base, dir)}`,
			});
			return;
		}
		if (visited.has(real)) {
			gaps.push({
				id: `loop:${relative(base, dir)}`,
				target: "discovery",
				kind: "unreadable",
				summary: `Symlink cycle skipped at ${relative(base, dir)}`,
			});
			return;
		}
		visited.add(real);
		let entries: Dirent[];
		try {
			entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
				a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
			);
		} catch {
			gaps.push({
				id: `unreadable:${relative(base, dir)}`,
				target: "discovery",
				kind: "unreadable",
				summary: `Cannot list ${relative(base, dir)}`,
			});
			return;
		}
		for (const entry of entries) {
			if (stopped) return;
			if (
				entry.name.startsWith(".") ||
				ignored.has(entry.name) ||
				exclude.includes(entry.name)
			)
				continue;
			const path = join(dir, entry.name);
			if (++count > maxEntries) {
				stopped = true;
				gaps.push({
					id: "limit:entries",
					target: "discovery",
					kind: "unsupported",
					summary: `Stopped after ${maxEntries} entries; narrow the root or exclude directories`,
				});
				return;
			}
			let isDirectory = entry.isDirectory();
			let isFile = entry.isFile();
			if (entry.isSymbolicLink()) {
				try {
					const stats = statSync(path);
					isDirectory = stats.isDirectory();
					isFile = stats.isFile();
				} catch {
					gaps.push({
						id: `broken:${relative(base, path)}`,
						target: "discovery",
						kind: "unreadable",
						summary: `Broken symlink ${relative(base, path)}`,
					});
					continue;
				}
			}
			if (isDirectory) visit(path, depth + 1);
			else if (isFile) files.push(path);
		}
	}
	visit(base, 0);
	return { base, files, gaps };
}

function manifest(dir: string) {
	const file = join(dir, "package.json");
	if (!existsSync(file)) return {};
	try {
		const data = JSON.parse(readFileSync(file, "utf8"));
		return data && typeof data === "object" ? data : {};
	} catch {
		return { invalid: true };
	}
}

export type Discovery = {
	root: string;
	targets: Target[];
	gaps: Gap[];
};

export function discover(
	root: string,
	options: { target?: string; config?: XpraxConfig } = {},
): Discovery {
	const base = resolve(root);
	if (!existsSync(base)) throw new UsageError(`Path does not exist: ${root}`);
	const stats = statSync(base);
	if (stats.isFile()) {
		if (!base.endsWith(".html"))
			throw new UsageError(`Not a supported file: ${root}`);
		const target: Target = {
			id: `web:${base.split("/").pop()}`,
			kind: "web",
			root: base.slice(0, base.lastIndexOf("/")) || "/",
			files: [base],
		};
		return { root: base, targets: [target], gaps: [] };
	}
	const { files, gaps } = walk(base, options.config?.exclude ?? []);
	const byRoot = new Map<string, { html: string[]; flutter: string[] }>();
	for (const file of files) {
		const dir = file.slice(0, file.lastIndexOf("/")) || "/";
		const group = byRoot.get(dir) ?? { html: [], flutter: [] };
		if (file.endsWith(".html")) group.html.push(file);
		if (file.endsWith("pubspec.yaml")) group.flutter.push(file);
		byRoot.set(dir, group);
	}
	const targets: Target[] = [];
	for (const [dir, group] of [...byRoot].sort(([a], [b]) =>
		a < b ? -1 : a > b ? 1 : 0,
	)) {
		const label = relative(base, dir) || ".";
		if (group.html.length)
			targets.push({
				id: `web:${label}`,
				kind: "web",
				root: dir,
				files: group.html.sort(),
				manifest: existsSync(join(dir, "package.json"))
					? join(dir, "package.json")
					: undefined,
			});
		if (group.flutter.length)
			targets.push({
				id: `flutter:${label}`,
				kind: "flutter",
				root: dir,
				files: group.flutter,
				manifest: group.flutter[0],
			});
		if (!group.html.length && !group.flutter.length) continue;
	}
	// Directories with a manifest but no checkable entry point are reported, not ignored.
	for (const file of files) {
		if (!file.endsWith("package.json")) continue;
		const dir = file.slice(0, file.lastIndexOf("/")) || "/";
		const data = manifest(dir);
		if (data.invalid) {
			gaps.push({
				id: `manifest:${relative(base, dir)}`,
				target: "discovery",
				kind: "unreadable",
				summary: `Malformed package.json in ${relative(base, dir)}`,
			});
			continue;
		}
		const group = byRoot.get(dir);
		if (group?.html.length || group?.flutter.length) continue;
		const declared = Object.keys({
			...(data.dependencies ?? {}),
			...(data.devDependencies ?? {}),
		}).filter((name) => dynamicFrameworks.includes(name));
		if (declared.length)
			targets.push({
				id: `unsupported:${relative(base, dir) || "."}`,
				kind: "unsupported",
				root: dir,
				files: [file],
				manifest: file,
				reason: `No static HTML entry point; ${declared.join(", ")} needs a running dev server or framework-specific adapter`,
			});
	}
	targets.sort((a, b) =>
		a.root === b.root ? (a.kind < b.kind ? -1 : 1) : a.root < b.root ? -1 : 1,
	);
	let selected = targets;
	const configTargets = options.config?.targets;
	if (configTargets?.length && !options.target)
		selected = selected.filter((target) =>
			configTargets.includes(target.kind as "web" | "flutter"),
		);
	if (options.target) {
		const request = options.target;
		const matches = targets.filter(
			(target) =>
				target.id === request ||
				target.kind === request ||
				target.root === resolve(request) ||
				target.root.startsWith(`${resolve(request)}/`),
		);
		if (matches.length > 1)
			throw new UsageError(
				`Ambiguous target ${request}: ${matches.map((t) => t.id).join(", ")}`,
			);
		if (!matches.length) throw new UsageError(`No project matches ${request}`);
		selected = matches;
	}
	return { root: base, targets: selected, gaps };
}
