import { expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { engines, launch } from "./browsers";

const cli = (...args: string[]) =>
	Bun.spawnSync(["bun", "tools/cli.ts", "check", "text-contrast", ...args]);
function rpc(args: object) {
	const req = {
		jsonrpc: "2.0",
		id: 1,
		method: "tools/call",
		params: { name: "text_contrast_v1", arguments: args },
	};
	return JSON.parse(
		Bun.spawnSync(["bun", "tools/mcp.ts"], {
			stdin: Buffer.from(`${JSON.stringify(req)}\n`),
		}).stdout.toString(),
	);
}
test("no fixture is incomplete; malformed input and MCP file access rejected", () => {
	const absent = cli();
	expect(absent.exitCode).toBe(2);
	expect(JSON.parse(absent.stdout.toString()).gaps).toEqual(["contrast"]);
	expect(cli("package.json").exitCode).toBe(2);
	expect(
		rpc({ text: "#000000", surface: "#ffffff", path: "package.json" }).error
			.code,
	).toBe(-32602);
});
test("Studio keyboard, local CLI fixture and MCP stdio agree before rounding", async () => {
	const dir = mkdtempSync(`${tmpdir()}/pairs-`);
	const browser = await launch(engines[0]);
	try {
		const page = await browser.newPage({ offline: true });
		await page.goto(
			new URL("../artifacts/solid/XPRAX_Studio.html", import.meta.url).href,
		);
		for (const [text, verdict] of [
			["#777777", "fail"],
			["#767676", "pass"],
		]) {
			const input = page.getByLabel("Warna teks");
			await input.fill(text);
			await input.press("Enter");
			const args = { text, surface: "#ffffff" };
			const file = `${dir}/pair.json`;
			writeFileSync(file, JSON.stringify(args));
			const run = cli(file);
			expect(run.exitCode).toBe(verdict === "pass" ? 0 : 1);
			const result = JSON.parse(run.stdout.toString()).evaluation;
			expect(result.verdict).toBe(verdict);
			expect(result.threshold).toBe(4.5);
			const data = JSON.parse((await page.locator("pre").textContent()) ?? "");
			expect(data.evaluation).toEqual(result);
			const reply = rpc(args);
			expect(reply.result.isError).toBe(false);
			expect(JSON.parse(reply.result.content[0].text)).toEqual(result);
			if (verdict === "fail") {
				expect(data.candidate.evaluation.verdict).toBe("pass");
				expect(data.candidate.identity).toBe("unknown");
				expect(await input.inputValue()).toBe(text);
				await page
					.getByRole("button", { name: "Gunakan #000000" })
					.press("Enter");
				expect(await input.inputValue()).toBe("#000000");
			}
		}
	} finally {
		await browser.close();
		rmSync(dir, { recursive: true });
	}
}, 30000);
