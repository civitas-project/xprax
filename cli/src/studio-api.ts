import { existsSync, type FSWatcher, watch } from "node:fs";
import { join } from "node:path";
import { version } from "../package.json";
import { checkProject } from "./app";
import type { EvaluationResult, Finding, Gap } from "./contract";
import { defaultRegistry } from "./registry";
import { createSession } from "./session";

export type StudioProject = {
	id: string;
	kind: EvaluationResult["projects"][number]["kind"];
	exit: number;
	summary: EvaluationResult["projects"][number]["summary"];
};

/**
 * The read-only projection the UI consumes. The CLI evaluation is the
 * authority for every field; the UI never recomputes pass or fail.
 */
export type StudioState = {
	generation: number;
	scanning: boolean;
	error?: string;
	root: string;
	scope: string;
	projects: StudioProject[];
	exit: EvaluationResult["exit"];
	summary: EvaluationResult["summary"];
	findings: Finding[];
	gaps: Gap[];
	limitations: string[];
};

export type StudioEvent =
	| { type: "rescan"; generation: number; scanning: true }
	| { type: "result"; generation: number; state: StudioState };

export type StudioListener = (event: StudioEvent) => void;

export type StudioApi = {
	state: () => StudioState;
	subscribe: (listener: StudioListener) => () => void;
	rescan: () => Promise<void>;
	close: () => void;
	stats: () => { watchers: number; generation: number };
};

/** The public shape the two Studio hosts expose at /api/capabilities. */
export const studioCapabilities = {
	schemaVersion: "1",
	api: "studio",
	version,
} as const;

type State = {
	result: EvaluationResult;
	generation: number;
	scanning: boolean;
	error?: string;
};

/**
 * Shared Studio backend for both hosts: the Bun.serve command and the Vite
 * middleware plugin. It owns the session cache, the file watchers, rescan
 * generations and the SSE subscribers. Project access is read-only.
 */
export async function createStudioApi(options: {
	root: string;
}): Promise<StudioApi> {
	const registry = defaultRegistry();
	const session = createSession();
	const state: State = {
		result: await checkProject({ root: options.root, registry, session }),
		generation: 0,
		scanning: false,
	};
	const listeners = new Set<StudioListener>();
	const watchers = new Map<string, FSWatcher>();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let closed = false;
	let active = false;
	let pending = false;
	let running: Promise<void> | undefined;

	const broadcast = (event: StudioEvent) => {
		for (const listener of listeners)
			try {
				listener(event);
			} catch {
				listeners.delete(listener);
			}
	};

	const payload = (): StudioState => ({
		generation: state.generation,
		scanning: state.scanning,
		error: state.error,
		root: state.result.source.root,
		scope: state.result.target,
		projects: state.result.projects.map((project) => ({
			id: project.id,
			kind: project.kind,
			exit: project.exit,
			summary: project.summary,
		})),
		exit: state.result.exit,
		summary: state.result.summary,
		findings: state.result.findings,
		gaps: state.result.gaps,
		limitations: state.result.limitations,
	});

	async function scan() {
		const generation = ++state.generation;
		state.scanning = true;
		broadcast({ type: "rescan", generation, scanning: true });
		try {
			const result = await checkProject({
				root: options.root,
				registry,
				session,
			});
			if (closed) return;
			state.result = result;
			state.scanning = false;
			state.error = undefined;
			watchFiles();
			broadcast({ type: "result", generation, state: payload() });
		} catch (error) {
			if (closed) return;
			state.scanning = false;
			state.error = error instanceof Error ? error.message : String(error);
			broadcast({ type: "result", generation, state: payload() });
		}
	}

	async function drain() {
		while (pending && !closed) {
			pending = false;
			await scan();
		}
	}

	/**
	 * Single-flight with one pending rerun: scans never overlap, so an older
	 * scan cannot commit after a newer request.
	 */
	function rescan() {
		if (closed) return Promise.resolve();
		pending = true;
		if (!active) {
			active = true;
			running = drain().finally(() => {
				active = false;
				running = undefined;
			});
		}
		return running ?? Promise.resolve();
	}

	function schedule() {
		if (closed || timer) return;
		timer = setTimeout(() => {
			timer = undefined;
			void rescan();
		}, 60);
	}

	function watchFiles() {
		for (const watcher of watchers.values()) watcher.close();
		watchers.clear();
		const files = new Set(state.result.source.files);
		for (const project of state.result.projects) {
			files.add(project.root);
			for (const input of project.inputs ?? []) files.add(input);
		}
		files.add(join(state.result.source.root, "xprax.json"));
		for (const file of files)
			if (existsSync(file))
				try {
					const watcher = watch(file, { persistent: false }, schedule);
					watcher.on("error", () => {
						watcher.close();
						watchers.delete(file);
					});
					watchers.set(file, watcher);
				} catch {
					/* The file vanished between discovery and watch. */
				}
	}

	watchFiles();

	return {
		state: payload,
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		rescan,
		close() {
			closed = true;
			if (timer) clearTimeout(timer);
			for (const watcher of watchers.values()) watcher.close();
			watchers.clear();
			listeners.clear();
		},
		stats: () => ({ watchers: watchers.size, generation: state.generation }),
	};
}
