import { isDeepStrictEqual } from "node:util";
import { assess, cases, publish, start } from "./evidence";
import { root, snapshot } from "./review";

async function qualify() {
	const { run, dir, release } = start(root);
	try {
		const inputs = await snapshot();
		if ("diagnostic" in inputs) return inputs;
		await Bun.write(`${dir}/inputs.json`, JSON.stringify(inputs));
		const child = Bun.spawn(
			[
				process.execPath,
				"test",
				"tests/example.test.ts",
				"tests/operation.test.ts",
				"tests/solid.test.ts",
			],
			{
				stdout: "inherit",
				stderr: "inherit",
				env: { ...process.env, XPRAX_DIALOG_RUN: String(run) },
			},
		);
		const code = await child.exited;
		const file = Bun.file(`${dir}/events.jsonl`);
		const decoder = new TextDecoder("utf-8", { fatal: true });
		const events = (
			(await file.exists()) ? decoder.decode(await file.bytes()) : ""
		)
			.split("\n")
			.filter(Boolean)
			.map((line) => JSON.parse(line));
		const rows = events.filter((e) => !e.host);
		for (const c of cases) {
			const blocked = events.find((e) => e.host === c.host);
			if (blocked && !rows.some((r) => r.id === c.id))
				rows.push({
					id: c.id,
					status: "blocked",
					reason: blocked.reason,
					outcome: "launch unavailable",
					runtime: "unavailable",
				});
		}
		const envelope = { version: 2, target: "dialog", run, inputs, rows, code };
		const result = assess(envelope, run, inputs);
		if (result.diagnostic === "invalid evidence") return result;
		if (!isDeepStrictEqual(inputs, await snapshot()))
			return { exit: 2, diagnostic: "inputs changed during run" };
		publish(dir, envelope);
		return result;
	} finally {
		release();
	}
}
try {
	const { exit, diagnostic } = await qualify();
	console.log(diagnostic);
	process.exitCode = exit;
} catch (error) {
	console.error(error);
	process.exitCode = 2;
}
