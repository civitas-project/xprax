import { expect, test } from "bun:test";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";

test("MCP stdio serves live CLI context and validates tool calls", async () => {
	const server = Bun.spawn([process.execPath, "tools/mcp.ts"], {
		stdin: "pipe",
		stdout: "pipe",
	});
	const lines = createInterface({ input: Readable.from(server.stdout) })[
		Symbol.asyncIterator
	]();
	async function send(line: string, id: string | number | null) {
		server.stdin.write(`${line}\n`);
		await server.stdin.flush();
		const reply = JSON.parse((await lines.next()).value ?? "");
		expect(reply.jsonrpc).toBe("2.0");
		expect(reply.id).toBe(id);
		return reply;
	}
	function rpc(id: string | number, method: string, params = {}) {
		return send(JSON.stringify({ jsonrpc: "2.0", id, method, params }), id);
	}
	try {
		expect(
			(
				await rpc(0, "initialize", {
					protocolVersion: "2025-06-18",
					capabilities: {},
					clientInfo: { name: "test", version: "1" },
				})
			).result.capabilities.tools,
		).toEqual({});
		server.stdin.write(
			'{"jsonrpc":"2.0","method":"notifications/initialized"}\n',
		);
		expect((await rpc("list", "tools/list")).result.tools).toMatchObject([
			{ name: "dialog_context" },
			{ name: "contrast" },
			{ name: "text_contrast_v1" },
		]);
		const result = (await rpc(2, "tools/call", { name: "dialog_context" }))
			.result;
		const cli = Bun.spawnSync([
			process.execPath,
			"tools/cli.ts",
			"context",
			"dialog",
		]);
		expect(JSON.parse(result.content[0].text)).toEqual(
			JSON.parse(cli.stdout.toString()),
		);
		expect(result.isError).toBe(false);
		for (const params of [
			{ name: "write" },
			{ name: "dialog_context", arguments: { path: "x" } },
			{ name: "contrast", arguments: { text: "#fff", surface: "#000000" } },
			{
				name: "contrast",
				arguments: { text: ["#ffffff"], surface: "#000000" },
			},
		]) {
			expect((await rpc(3, "tools/call", params)).error.code).toBe(-32602);
		}
		expect((await send("{", null)).error.code).toBe(-32700);
		expect((await send("null", null)).error.code).toBe(-32600);
		expect((await rpc(4, "tools/write")).error.code).toBe(-32601);
		const check = await rpc(5, "tools/call", {
			name: "contrast",
			arguments: { text: "#ffffff", surface: "#000000" },
		});
		expect(JSON.parse(check.result.content[0].text)).toEqual({
			ratio: 21,
			minimum: 4.5,
			pass: true,
		});
		server.stdin.end();
		expect(await server.exited).toBe(0);
	} finally {
		server.kill();
	}
});
