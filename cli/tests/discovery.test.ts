import { expect, test } from "bun:test";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { discover, readConfig, UsageError, writeConfig } from "../src/discover";

function temp() {
	return mkdtempSync(join(tmpdir(), "xprax-m80-"));
}
function files(root: string, entries: Record<string, string>) {
	for (const [path, content] of Object.entries(entries)) {
		const file = join(root, path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, content);
	}
}
function snapshot(root: string) {
	const entries: string[] = [];
	const bytes = new Map<string, string>();
	function walk(dir: string) {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const path = join(dir, entry.name);
			entries.push(relative(root, path));
			if (entry.isDirectory()) walk(path);
			else bytes.set(relative(root, path), readFileSync(path, "hex"));
		}
	}
	walk(root);
	entries.sort();
	return { entries, bytes: [...bytes].sort() };
}

test("detects Web, Flutter and mixed roots deterministically", () => {
	const root = temp();
	try {
		files(root, {
			"a/app/pubspec.yaml": "name: app\n",
			"a/site/index.html": "<p>hi</p>",
			"a/site/about.html": "<p>about</p>",
			"b/site/index.html": "<p>other</p>",
		});
		const found = discover(root);
		expect(found.targets.map((t) => t.id)).toEqual([
			"flutter:a/app",
			"web:a/site",
			"web:b/site",
		]);
		expect(found.targets[1].files.length).toBe(2);
		expect(discover(root, { target: "flutter" }).targets).toHaveLength(1);
		expect(() => discover(root, { target: "web" })).toThrow("Ambiguous");
		expect(discover(root, { target: "web:b/site" }).targets).toHaveLength(1);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("reports unsupported frameworks and empty roots", () => {
	const root = temp();
	try {
		files(root, {
			"web/package.json": JSON.stringify({ dependencies: { next: "15" } }),
		});
		const found = discover(root);
		expect(found.targets[0].kind).toBe("unsupported");
		expect(found.targets[0].reason).toContain("next");
		const empty = temp();
		try {
			expect(discover(empty).targets).toEqual([]);
		} finally {
			rmSync(empty, { recursive: true, force: true });
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("ignores dependencies and hidden trees, never runs scripts, and changes nothing", () => {
	const root = temp();
	try {
		files(root, {
			"site/index.html": "<p>hi</p>",
			"site/package.json": JSON.stringify({
				scripts: { postinstall: "touch sentinel" },
			}),
			"site/node_modules/pkg/index.html": "<p>ignored</p>",
			"site/.hidden/index.html": "<p>ignored</p>",
		});
		const before = snapshot(root);
		const found = discover(root);
		expect(found.targets).toHaveLength(1);
		expect(existsSync(join(root, "site", "sentinel"))).toBe(false);
		expect(snapshot(root)).toEqual(before);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("survives symlink loops, spaces and malformed manifests", () => {
	const root = temp();
	try {
		files(root, {
			"with space/index.html": "<p>hi</p>",
			"bad/package.json": "{oops",
			"bad/index.html": "<p>hi</p>",
		});
		symlinkSync("../with space", join(root, "with space", "loop"));
		const found = discover(root);
		expect(found.targets.map((t) => t.id)).toContain("web:with space");
		expect(found.gaps.some((g) => g.id.startsWith("loop:"))).toBe(true);
		expect(found.gaps.some((g) => g.id.startsWith("manifest:"))).toBe(true);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("reports unreadable directories as gaps", () => {
	const root = temp();
	const locked = join(root, "locked");
	try {
		mkdirSync(locked);
		chmodSync(locked, 0o000);
		const found = discover(root);
		expect(found.gaps.some((g) => g.kind === "unreadable")).toBe(true);
	} finally {
		chmodSync(locked, 0o755);
		rmSync(root, { recursive: true, force: true });
	}
});

test("init stores versioned choices without overwriting", () => {
	const root = temp();
	try {
		expect(readConfig(root)).toBeUndefined();
		expect(
			writeConfig(root, { schemaVersion: 1, targets: ["web"] }).written,
		).toBe(true);
		expect(readConfig(root)?.targets).toEqual(["web"]);
		expect(
			writeConfig(root, { schemaVersion: 1, targets: ["flutter"] }).written,
		).toBe(false);
		expect(readConfig(root)?.targets).toEqual(["web"]);
		files(root, { "xprax.json": JSON.stringify({ schemaVersion: 2 }) });
		expect(() => readConfig(root)).toThrow(UsageError);
		files(root, { "xprax.json": "{oops" });
		expect(() => readConfig(root)).toThrow(UsageError);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
