import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkProject } from "../src/app";
import { AdapterRegistry, defaultRegistry } from "../src/registry";
import { webAdapter } from "../src/web";

function project(entries: Record<string, string>) {
	const root = mkdtempSync(join(tmpdir(), "xprax-m86-"));
	for (const [path, content] of Object.entries(entries)) {
		const file = join(root, path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, content);
	}
	return root;
}
const html = (ink: string) =>
	`<p style="color:${ink};background:#ffffff">text</p>`;
const dart = (ink: string) =>
	`import 'package:flutter/material.dart';\nWidget build() => Text('Hello', style: TextStyle(color: Color(0xFF${ink.slice(1)}), backgroundColor: Color(0xFFFFFFFF)));\n`;

test("equivalent opaque pairs agree across Web and Flutter", async () => {
	const root = project({
		"site/index.html": html("#777777"),
		"app/pubspec.yaml": "name: app\n",
		"app/lib/main.dart": dart("#777777"),
	});
	try {
		const result = await checkProject({ root });
		const web = result.projects.find((p) => p.kind === "web");
		const flutter = result.projects.find((p) => p.kind === "flutter");
		expect(web?.exit).toBe(1);
		expect(flutter?.exit).toBe(1);
		expect(web?.findings[0].observed).toMatchObject({ text: "#777777" });
		expect(flutter?.findings[0].observed).toMatchObject({ text: "#777777" });
		const webFinding = web?.findings[0];
		const flutterFinding = flutter?.findings[0];
		expect(webFinding).toBeDefined();
		expect(flutterFinding).toBeDefined();
		if (webFinding && flutterFinding)
			expect((webFinding.observed as { ratio: number }).ratio).toBeCloseTo(
				(flutterFinding.observed as { ratio: number }).ratio,
				12,
			);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
	const passing = project({
		"site/index.html": html("#767676"),
		"app/pubspec.yaml": "name: app\n",
		"app/lib/main.dart": dart("#767676"),
	});
	try {
		const result = await checkProject({ root: passing });
		expect(result.exit).toBe(0);
		expect(result.findings).toEqual([]);
	} finally {
		rmSync(passing, { recursive: true, force: true });
	}
});

test("dynamic Flutter values stay incomplete", async () => {
	const root = project({
		"app/pubspec.yaml": "name: app\n",
		"app/lib/main.dart": `Widget build(BuildContext context) => Text('Hi', style: TextStyle(color: Theme.of(context).colorScheme.onSurface, backgroundColor: Color(0xFFFFFFFF)));`,
	});
	try {
		const result = await checkProject({ root });
		expect(result.exit).toBe(2);
		expect(result.findings).toEqual([]);
		expect(result.gaps[0].summary).toContain("dynamic theme value");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("mixed workspaces keep findings separate and Web never needs Flutter", async () => {
	const root = project({
		"site/index.html": html("#777777"),
		"app/pubspec.yaml": "name: app\n",
		"app/lib/main.dart": dart("#767676"),
	});
	try {
		const result = await checkProject({ root });
		const web = result.projects.find((p) => p.kind === "web");
		const flutter = result.projects.find((p) => p.kind === "flutter");
		expect(web?.id).not.toBe(flutter?.id);
		expect(web?.findings).toHaveLength(1);
		expect(flutter?.findings).toEqual([]);
		expect(result.gaps.every((gap) => !gap.summary.includes("Flutter"))).toBe(
			true,
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("adapter contract is versioned and registered explicitly", () => {
	const registry = new AdapterRegistry();
	expect(() =>
		registry.register({ contractVersion: "999", adapter: webAdapter }),
	).toThrow("Incompatible adapter contract");
	const tiny = {
		id: "tiny",
		version: "1",
		contractVersion: "1",
		supports: () => true,
		extract: async () => ({ facts: [], gaps: [], checked: 0 }),
	};
	registry.register({ contractVersion: "1", adapter: tiny });
	expect(registry.list()).toEqual([
		{ id: "tiny", version: "1", contractVersion: "1" },
	]);
	expect(() =>
		registry.register({ contractVersion: "1", adapter: tiny }),
	).toThrow("already registered");
	const root = project({
		"index.html": html("#777777"),
		"xprax-adapter.json": '{"id":"auto"}',
		"adapter.ts": "export default {}",
	});
	try {
		const before = defaultRegistry().list();
		const result = Bun.spawnSync([
			process.execPath,
			"-e",
			`import {checkProject} from './cli/src/app';const r=await checkProject({root:'${root}'});console.log(r.projects.map(p=>p.kind).join(','))`,
		]);
		expect(result.stdout.toString().trim()).toBe("web");
		expect(defaultRegistry().list()).toEqual(before);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
