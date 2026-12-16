import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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
			).result,
		).toMatchObject({
			capabilities: { tools: {} },
			serverInfo: { version: (await Bun.file("package.json").json()).version },
		});
		server.stdin.write(
			'{"jsonrpc":"2.0","method":"notifications/initialized"}\n',
		);
		expect((await rpc("list", "tools/list")).result.tools).toMatchObject([
			{ name: "dialog_context" },
			{ name: "contrast" },
			{ name: "text_contrast_v1" },
			...[
				"alpha_contrast",
				"gradient_contrast",
				"identity_palette",
				"propose_tokens",
				"confirmation_context",
			].map((name) => ({ name, annotations: { readOnlyHint: true } })),
		]);
		async function invoke(name: string, args: unknown) {
			return JSON.parse(
				(await rpc(7, "tools/call", { name, arguments: args })).result
					.content[0].text,
			);
		}
		expect((await invoke("confirmation_context", {})).target).toBe(
			"confirmation",
		);
		expect(
			(
				await invoke("alpha_contrast", {
					text: "#00000000",
					surface: "#ffffff",
				})
			).ratio,
		).toBe(1);
		expect(
			(
				await invoke("gradient_contrast", {
					text: "#000000",
					stops: ["#ffffff", "#eeeeee"],
				})
			).verdict,
		).toBe("pass");
		expect(
			(
				await invoke("identity_palette", {
					color: "#ffffff",
					palette: ["#000000"],
				})
			).pass,
		).toBe(false);
		const args = {
			authority: "kdl",
			source: "color ink 0 0 0",
			destination: "{}",
			baseDtcg: "{}",
		};
		const proposal = await invoke("propose_tokens", args);
		const { approveLocal } = await import("../tools/proposal");
		const dir = mkdtempSync(`${tmpdir()}/proposal-`),
			src = `${dir}/source`,
			dst = `${dir}/dest`;
		try {
			writeFileSync(src, args.source);
			writeFileSync(dst, "{ }");
			const apply = (p = proposal, confirmation = "approve") =>
				approveLocal(p, src, dst, args.baseDtcg, confirmation);
			await expect(apply()).rejects.toThrow("stale");
			writeFileSync(dst, "{}");
			await expect(apply(proposal, "no")).rejects.toThrow();
			await expect(apply({ ...proposal, output: "{}" })).rejects.toThrow();
			expect(readFileSync(dst, "utf8")).toBe("{}");
			await apply();
			expect(readFileSync(dst, "utf8")).toBe(proposal.output);
		} finally {
			rmSync(dir, { recursive: true });
		}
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
			{ name: "approve_tokens", arguments: proposal },
			{ name: "propose_tokens", arguments: { ...args, path: "x" } },
			{
				name: "gradient_contrast",
				arguments: { text: "#ffffff", stops: ["#000000", null] },
			},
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
