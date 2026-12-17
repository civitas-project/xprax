import { expect, test } from "bun:test";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { createStudio } from "../tools/studio";

const repo = resolve(import.meta.dir, "..");

const failing = `<p style="color:#777777;background:#ffffff">Delete account</p>`;
const passing = `<p style="color:#767676;background:#ffffff">Delete account</p>`;

async function fetchText(url: string) {
	const response = await fetch(url);
	return { status: response.status, text: await response.text() };
}

async function until(check: () => Promise<boolean>, timeout = 30_000) {
	const deadline = Date.now() + timeout;
	while (Date.now() < deadline) {
		try {
			if (await check()) return true;
		} catch {
			/* The module may not compile yet. */
		}
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	return false;
}

test("dev studio serves the Studio UI with the API middleware, updates and recovers from compile errors", async () => {
	const root = mkdtempSync(join(tmpdir(), "xprax-dev-project-"));
	writeFileSync(join(root, "index.html"), failing);
	const ui = mkdtempSync(join(tmpdir(), "xprax-dev-ui-"));
	symlinkSync(join(repo, "node_modules"), join(ui, "node_modules"), "dir");
	writeFileSync(
		join(ui, "index.html"),
		`<!doctype html>
<html><body><div id="root"></div><script type="module" src="/entry.tsx"></script></body></html>`,
	);
	const entry = join(ui, "entry.tsx");
	const app = relative(ui, join(repo, "studio", "src", "app.tsx")).replaceAll(
		"\\",
		"/",
	);
	const source = (label: string) => `import { render } from "solid-js/web";
import { App } from ${JSON.stringify(app)};
const label = ${JSON.stringify(label)};
render(() => <><p id="label">{label}</p><App /></>, document.getElementById("root")!);
`;
	writeFileSync(entry, source("first"));
	const port = 20000 + Math.floor(Math.random() * 20000);
	const studio = await createStudio({
		root,
		uiRoot: ui,
		port,
		open: false,
		generate: false,
		cacheDir: join(ui, ".vite-cache"),
	});
	// Invalidate explicitly: a loaded machine can drop filesystem watch events,
	// while the compile-error behavior under test is Vite's, not the kernel's.
	const writeUi = (content: string) => {
		writeFileSync(entry, content);
		studio.server.moduleGraph.onFileChange(entry);
	};
	try {
		const page = await fetchText(studio.url);
		expect(page.status).toBe(200);
		expect(page.text).toContain("/@vite/client");
		expect(page.text).toContain('id="root"');
		const moduleUrl = new URL("entry.tsx", studio.url).href;
		expect((await fetchText(moduleUrl)).text).toContain("first");
		const state = await (await fetch(new URL("api/result", studio.url))).json();
		expect(state.findings).toHaveLength(1);
		expect(state.root).toBe(root);
		const capabilities = await (
			await fetch(new URL("api/capabilities", studio.url))
		).json();
		expect(capabilities).toMatchObject({ schemaVersion: "1", api: "studio" });
		// The checked project is read in-process, never served by Vite.
		const exposed = await fetch(
			new URL(`/@fs${join(root, "index.html")}`, studio.url),
		);
		expect([403, 404]).toContain(exposed.status);
		const rescan = await fetch(new URL("api/rescan", studio.url), {
			method: "POST",
		});
		expect(rescan.status).toBe(202);
		writeFileSync(join(root, "index.html"), passing);
		expect(
			await until(
				async () =>
					(await (await fetch(new URL("api/result", studio.url))).json())
						.findings.length === 0,
			),
		).toBe(true);
		writeUi(source("second"));
		expect(
			await until(async () =>
				(await fetchText(moduleUrl)).text.includes("second"),
			),
		).toBe(true);
		writeUi("const = ;");
		expect(
			await until(async () => (await fetchText(moduleUrl)).status === 500),
		).toBe(true);
		writeUi(source("first"));
		expect(
			await until(async () => (await fetchText(moduleUrl)).status === 200),
		).toBe(true);
	} finally {
		await studio.stop();
		rmSync(root, { recursive: true, force: true });
		rmSync(ui, { recursive: true, force: true });
	}
}, 90_000);
