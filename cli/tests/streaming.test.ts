import { expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkProject } from "../src/app";
import { run } from "../src/main";
import { encode, projection, read, reassemble } from "../src/ndjson";
import { startStudio } from "../src/studio";

const failing = `<p style="color:#777777;background:#ffffff">Delete account</p>`;

function capture() {
	const out: string[] = [];
	const err: string[] = [];
	return {
		out,
		err,
		io: {
			stdout: (text: string) => out.push(text),
			stderr: (text: string) => err.push(text),
			isTTY: false,
			cwd: process.cwd(),
		},
	};
}

test("NDJSON records one run with monotonic sequence and rejects bad streams", async () => {
	const root = mkdtempSync(join(tmpdir(), "xprax-stream-"));
	writeFileSync(join(root, "index.html"), failing);
	try {
		const result = await checkProject({ root, runId: "stream-run" });
		const text = encode(result);
		const valid = read(text);
		expect(valid.complete).toBe(true);
		if (!valid.complete) return;
		expect(valid.events[0].type).toBe("started");
		expect(valid.events.at(-1)?.type).toBe("finished");
		expect(valid.events.filter((e) => e.type === "finished")).toHaveLength(1);
		expect(valid.events.map((e) => e.seq)).toEqual(
			valid.events.map((_, index) => index),
		);
		expect(reassemble(valid.events)).toEqual(projection(result));
		const lines = text.trim().split("\n");
		const mutate = (
			index: number,
			change: (event: Record<string, unknown>) => unknown,
		) => {
			const copy = [...lines];
			copy[index] = JSON.stringify(change(JSON.parse(copy[index])));
			return copy.join("\n");
		};
		expect(
			read(mutate(1, (event) => ({ ...event, runId: "other" }))),
		).toMatchObject({
			complete: false,
			reason: "mixed runs",
		});
		expect(
			read(lines.filter((_, index) => index !== 1).join("\n")),
		).toMatchObject({
			complete: false,
			reason: "missing sequence",
		});
		expect(read(mutate(1, () => "{"))).toMatchObject({
			complete: false,
		});
		const duplicate = `${text}${JSON.stringify({ ...JSON.parse(lines.at(-1) as string), seq: lines.length })}\n`;
		expect(read(duplicate)).toMatchObject({
			complete: false,
			reason: "duplicate completion",
		});
		expect(read(lines.slice(0, -1).join("\n"))).toMatchObject({
			complete: false,
			reason: "truncated stream",
		});
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("JSON, NDJSON, Studio and MCP agree on one controlled result", async () => {
	const root = mkdtempSync(join(tmpdir(), "xprax-agent-"));
	writeFileSync(join(root, "index.html"), failing);
	const studio = await startStudio({ root, open: false, port: 0 });
	try {
		const json = capture();
		expect(await run(["check", root, "--format", "json"], json.io)).toBe(1);
		expect(json.err).toEqual([]);
		const expected = projection(JSON.parse(json.out.join("\n")));

		const ndjson = capture();
		expect(await run(["check", root, "--format", "ndjson"], ndjson.io)).toBe(1);
		expect(ndjson.err).toEqual([]);
		const stream = read(ndjson.out.join("\n"));
		expect(stream.complete).toBe(true);
		if (stream.complete) expect(reassemble(stream.events)).toEqual(expected);

		const state = await (await fetch(`${studio.url}api/result`)).json();
		expect({
			findings: state.findings,
			gaps: state.gaps,
			summary: state.summary,
			exit: state.exit,
		}).toEqual(expected);

		const input = [
			{ jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
			{ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
			{
				jsonrpc: "2.0",
				id: 3,
				method: "tools/call",
				params: { name: "project_check", arguments: {} },
			},
			{
				jsonrpc: "2.0",
				id: 4,
				method: "tools/call",
				params: { name: "project_check", arguments: { path: "../" } },
			},
			{
				jsonrpc: "2.0",
				id: 5,
				method: "tools/call",
				params: { name: "project_check", arguments: { path: "." } },
			},
			{
				jsonrpc: "2.0",
				id: 6,
				method: "tools/call",
				params: { name: "write", arguments: {} },
			},
		]
			.map((request) => JSON.stringify(request))
			.join("\n");
		const mcp = Bun.spawnSync(
			[
				"bash",
				"-c",
				`printf '%s\\n' "$XPRAX_INPUT" | "${process.execPath}" cli/src/main.ts mcp "${root}"`,
			],
			{ env: { ...process.env, XPRAX_INPUT: input } },
		);
		expect(mcp.exitCode).toBe(0);
		const replies = mcp.stdout
			.toString()
			.trim()
			.split("\n")
			.map((line) => JSON.parse(line));
		expect(replies).toHaveLength(6);
		expect(
			replies[1].result.tools.map((tool: { name: string }) => tool.name),
		).toEqual(
			expect.arrayContaining([
				"dialog_context",
				"contrast",
				"propose_tokens",
				"project_check",
			]),
		);
		expect(replies[3].error.code).toBe(-32602);
		expect(replies[5].error.code).toBe(-32602);
		const checked = JSON.parse(replies[2].result.content[0].text);
		expect(projection(checked)).toEqual(expected);
		const again = JSON.parse(replies[4].result.content[0].text);
		expect(projection(again)).toEqual(expected);
	} finally {
		await studio.stop();
		rmSync(root, { recursive: true, force: true });
	}
}, 60_000);
