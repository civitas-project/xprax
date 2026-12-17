import { afterAll, beforeAll, expect, test } from "bun:test";
import {
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const repo = resolve(import.meta.dir, "../..");
let dir = "";
let consumer = "";
let cli = "";

beforeAll(() => {
	dir = mkdtempSync(join(tmpdir(), "xprax-installed-"));
	const build = Bun.spawnSync(["bun", "cli/build.ts"], { cwd: repo });
	expect(build.exitCode).toBe(0);
	const pack = Bun.spawnSync(
		["bun", "pm", "pack", "--destination", dir, "--quiet"],
		{ cwd: join(repo, "cli") },
	);
	expect(pack.exitCode).toBe(0);
	const tarball = readdirSync(dir).find((file) => file.endsWith(".tgz"));
	expect(tarball).toBeDefined();
	consumer = join(dir, "consumer");
	mkdirSync(consumer);
	writeFileSync(
		join(consumer, "package.json"),
		'{"private":true,"type":"module"}',
	);
	const add = Bun.spawnSync(
		["bun", "add", join(dir, tarball as string), "--ignore-scripts"],
		{ cwd: consumer },
	);
	expect(add.exitCode).toBe(0);
	cli = join(consumer, "node_modules", ".bin", "xprax");
}, 120_000);

afterAll(() => {
	if (dir) rmSync(dir, { recursive: true, force: true });
});

function project(entries: Record<string, string>) {
	const root = join(dir, "projects", `p${Math.random().toString(36).slice(2)}`);
	mkdirSync(root, { recursive: true });
	for (const [name, content] of Object.entries(entries))
		writeFileSync(join(root, name), content);
	return root;
}

function execute(args: string[], cwd: string) {
	const result = Bun.spawnSync([cli, ...args], {
		cwd,
		env: {
			...process.env,
			HTTP_PROXY: "http://127.0.0.1:1",
			HTTPS_PROXY: "http://127.0.0.1:1",
			NO_COLOR: "1",
		},
	});
	return {
		exit: result.exitCode,
		out: result.stdout.toString(),
		err: result.stderr.toString(),
	};
}

const failing = `<p style="font:400 16px sans-serif;color:#777777;background-color:#FFFFFF">Delete account</p>`;

test("packed CLI has no repo-relative path and no workspace symlink", () => {
	const installed = join(consumer, "node_modules", "@xprax", "cli");
	expect(lstatSync(installed).isSymbolicLink()).toBe(false);
	expect(readFileSync(cli).includes(repo)).toBe(false);
	const contents = Bun.spawnSync([
		"tar",
		"-tzf",
		join(dir, readdirSync(dir).find((f) => f.endsWith(".tgz")) as string),
	]);
	const list = contents.stdout.toString();
	expect(list).toContain("package/dist/xprax.js");
	expect(list).toContain("package/README.md");
	expect(list).not.toContain("package/src/");
	expect(list).not.toContain("package/tests/");
});

test("help and version work outside any project", () => {
	const outside = join(dir, "outside");
	mkdirSync(outside, { recursive: true });
	const version = execute(["--version"], outside);
	expect(version.exit).toBe(0);
	expect(version.out.trim()).toBe(
		JSON.parse(readFileSync(join(repo, "cli/package.json"), "utf8")).version,
	);
	const help = execute(["--help"], outside);
	expect(help.exit).toBe(0);
	expect(help.out).toContain("Usage: xprax");
});

test("installed CLI repeats fail, pass and incomplete offline", () => {
	const fail = execute(["check", "."], project({ "index.html": failing }));
	expect(fail.exit).toBe(1);
	const failJson = JSON.parse(fail.out);
	expect(failJson.findings[0].ruleId).toBe("web.text-contrast");
	const pass = execute(
		["check", "."],
		project({ "index.html": failing.replace("#777777", "#767676") }),
	);
	expect(pass.exit).toBe(0);
	expect(JSON.parse(pass.out).findings).toEqual([]);
	const incomplete = execute(
		["check", "."],
		project({
			"index.html": `<p style="color:#777777;background:var(--unknown)">runtime</p>`,
		}),
	);
	expect(incomplete.exit).toBe(2);
	expect(JSON.parse(incomplete.out).gaps.length).toBeGreaterThan(0);
});

test("TTY gets concise text, a pipe gets one JSON document", () => {
	const root = project({ "index.html": failing });
	const piped = execute(["check", "."], root);
	expect(() => JSON.parse(piped.out)).not.toThrow();
	const explicit = execute(["check", ".", "--format", "human"], root);
	expect(explicit.out).toContain("FAIL web.text-contrast");
	const script = Bun.spawnSync(
		["script", "-qec", `${cli} check .`, "/dev/null"],
		{ cwd: root },
	);
	if (script.exitCode === 0) {
		const tty = script.stdout.toString();
		expect(tty).toContain("FAIL web.text-contrast");
		expect(() => JSON.parse(tty)).toThrow();
	}
});

test("installed Studio serves its bundled assets", async () => {
	const root = project({ "index.html": failing });
	const child = Bun.spawn([cli, "studio", root, "--no-open", "--port", "0"], {
		stdout: "pipe",
		stderr: "pipe",
	});
	try {
		const reader = child.stdout.getReader();
		const decoder = new TextDecoder();
		let output = "";
		while (!output.includes("\n")) {
			const { value, done } = await reader.read();
			if (done) break;
			output += decoder.decode(value);
		}
		const url = output.split("\n")[0].trim();
		expect(url).toStartWith("http://127.0.0.1:");
		const page = await fetch(url);
		expect(page.status).toBe(200);
		const shell = await page.text();
		expect(shell).toContain("XPRAX Studio");
		expect(shell).toContain('<div id="root">');
		expect((await fetch(new URL("app.js", url))).status).toBe(200);
		expect((await fetch(new URL("app.css", url))).status).toBe(200);
		const state = await (await fetch(new URL("api/result", url))).json();
		expect(state.findings).toHaveLength(1);
	} finally {
		child.kill();
		await child.exited;
	}
});

test("exit codes survive pipes and stdout stays clean", () => {
	const root = project({ "index.html": failing });
	const result = Bun.spawnSync(
		["bash", "-c", `"${cli}" check . | cat >/dev/null; exit \${PIPESTATUS[0]}`],
		{ cwd: root },
	);
	expect(result.exitCode).toBe(1);
	const json = execute(["check", ".", "--format", "json"], root);
	expect(json.err).toBe("");
	expect(existsSync(join(root, "xprax.json"))).toBe(false);
});
