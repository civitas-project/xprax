import { createInterface } from "node:readline";
import { version } from "../package.json";
import { type ContextHandler, serve } from "./mcp-protocol";

const spawnContext =
	(target: string): ContextHandler =>
	async () => {
		try {
			// Load rules in a fresh process so their definitions match the files being hashed.
			const run = Bun.spawnSync([
				process.execPath,
				`${import.meta.dir}/cli.ts`,
				"context",
				target,
			]);
			const text = run.stdout.toString().trim();
			const data = JSON.parse(text);
			if ([0, 1, 2].includes(run.exitCode) && data.exit === run.exitCode)
				return { text };
		} catch {
			/* Missing or invalid CLI output. */
		}
		return {
			text:
				target === "dialog"
					? "Could not read dialog context"
					: "Could not read confirmation context",
			isError: true,
		};
	};

await serve(
	createInterface({ input: process.stdin }),
	(line) => console.log(line),
	{
		dialogContext: spawnContext("dialog"),
		confirmationContext: spawnContext("confirmation"),
	},
	{ name: "xprax", version },
);
