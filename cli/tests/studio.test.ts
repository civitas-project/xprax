import { beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { studioAssets } from "../../tests/studio-assets";
import { checkProject } from "../src/app";
import { startStudio } from "../src/studio";

const failing = `<p style="color:#777777;background:#ffffff">Delete account</p>`;
const passing = `<p style="color:#767676;background:#ffffff">Delete account</p>`;

let assets = "";

beforeAll(async () => {
	assets = await studioAssets();
}, 120_000);

function project(entries: Record<string, string>) {
	const root = mkdtempSync(join(tmpdir(), "xprax-studio-"));
	for (const [name, content] of Object.entries(entries))
		writeFileSync(join(root, name), content);
	return root;
}

/** Raw HTTP so the request line reaches the server undecoded and unnormalized. */
function rawStatus(port: number | undefined, path: string): Promise<number> {
	if (port === undefined) throw Error("Studio has no port");
	return new Promise((resolve, reject) => {
		const req = request(
			{ host: "127.0.0.1", port, path, method: "GET" },
			(response) => {
				response.resume();
				resolve(response.statusCode ?? 0);
			},
		);
		req.on("error", reject);
		req.end();
	});
}

async function nextEvent(
	response: Response,
	predicate: (event: {
		type: string;
		generation?: number;
		state?: { findings?: unknown[]; exit?: number };
	}) => boolean,
	timeout = 8000,
) {
	const reader = response.body?.getReader();
	if (!reader) throw Error("No event stream");
	const decoder = new TextDecoder();
	let buffer = "";
	const deadline = Date.now() + timeout;
	while (Date.now() < deadline) {
		const read = reader.read();
		const timer = new Promise<never>((_, reject) =>
			setTimeout(() => reject(Error("SSE timeout")), deadline - Date.now()),
		);
		const { value, done } = await Promise.race([read, timer]);
		if (done) break;
		buffer += decoder.decode(value);
		const parts = buffer.split("\n\n");
		buffer = parts.pop() ?? "";
		for (const part of parts) {
			if (!part.startsWith("data: ")) continue;
			const event = JSON.parse(part.slice(6));
			if (predicate(event)) {
				await reader.cancel();
				return event;
			}
		}
	}
	throw Error("SSE timeout");
}

test("studio serves the Solid shell and the CLI projection, rejects traversal, rescans and shuts down", async () => {
	const root = project({ "index.html": failing });
	const studio = await startStudio({ root, open: false, port: 0, assets });
	try {
		expect(studio.url.startsWith("http://127.0.0.1:")).toBe(true);
		expect(studio.stats().watchers).toBeGreaterThan(0);
		const page = await fetch(studio.url);
		expect(page.status).toBe(200);
		const shell = await page.text();
		expect(shell).toContain('<div id="root">');
		expect(shell).toContain("XPRAX Studio");
		expect((await fetch(`${studio.url}app.js`)).status).toBe(200);
		expect((await fetch(`${studio.url}app.css`)).status).toBe(200);
		const expected = await checkProject({ root });
		const state = await (await fetch(`${studio.url}api/result`)).json();
		expect(state.root).toBe(expected.source.root);
		expect(state.scope).toBe(expected.target);
		expect(state.exit).toBe(expected.exit);
		expect(state.summary).toEqual(expected.summary);
		expect(state.findings).toEqual(expected.findings);
		expect(state.gaps).toEqual(expected.gaps);
		expect(state.limitations).toEqual(expected.limitations);
		expect(state.findings).toHaveLength(1);
		const capabilities = await (
			await fetch(`${studio.url}api/capabilities`)
		).json();
		expect(capabilities.schemaVersion).toBe("1");
		expect(capabilities.api).toBe("studio");
		expect(typeof capabilities.version).toBe("string");
		const method = await fetch(`${studio.url}api/result`, { method: "POST" });
		expect(method.status).toBe(405);
		const result = await fetch(`${studio.url}api/result`);
		expect(result.headers.get("cache-control")).toBe("no-store");
		for (const path of [
			"/../cli/package.json",
			"/%2e%2e/cli/package.json",
			"/app.js%2f..%2f..%2fpackage.json",
			"/..%5cpackage.json",
			"/%zz",
			"/etc/passwd",
		])
			expect(await rawStatus(studio.port, path)).toBe(404);
		const rescan = await fetch(`${studio.url}api/rescan`, { method: "POST" });
		expect(rescan.status).toBe(202);
		const events = await fetch(`${studio.url}api/events`);
		writeFileSync(join(root, "index.html"), passing);
		const event = await nextEvent(
			events,
			(item) => item.type === "result" && item.state?.findings?.length === 0,
		);
		expect(event.state.exit).toBe(0);
	} finally {
		await studio.stop();
	}
	expect(studio.stats().watchers).toBe(0);
	await expect(fetch(studio.url)).rejects.toThrow();
	rmSync(root, { recursive: true, force: true });
});

test("studio watches the inputs the adapter read, not only entry files", async () => {
	const root = project({
		"index.html": `<link rel="stylesheet" href="style.css"><p class="note">Delete account</p>`,
		"style.css": `.note{color:#777777;background:#ffffff}`,
	});
	const studio = await startStudio({ root, open: false, port: 0, assets });
	try {
		const events = await fetch(`${studio.url}api/events`);
		writeFileSync(
			join(root, "style.css"),
			`.note{color:#767676;background:#ffffff}`,
		);
		const event = await nextEvent(
			events,
			(item) =>
				item.type === "result" &&
				(item.generation ?? 0) > 0 &&
				item.state?.findings?.length === 0,
		);
		expect(event.generation).toBeGreaterThan(0);
	} finally {
		await studio.stop();
		rmSync(root, { recursive: true, force: true });
	}
});

test("studio falls back to a free port and survives a failed browser launch", async () => {
	const root = project({ "index.html": failing });
	const first = await startStudio({ root, open: false, port: 0, assets });
	try {
		const second = await startStudio({
			root,
			open: true,
			port: first.port,
			assets,
			opener: () => {
				throw Error("no browser");
			},
		});
		try {
			expect(second.port).not.toBe(first.port);
			expect(second.url).toContain(String(second.port));
			expect((await fetch(second.url)).status).toBe(200);
		} finally {
			await second.stop();
		}
	} finally {
		await first.stop();
		rmSync(root, { recursive: true, force: true });
	}
});
