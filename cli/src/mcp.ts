import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import {
	content,
	error,
	type McpHandlers,
	serve,
	tool,
} from "../../tools/mcp-protocol";
import { version } from "../package.json";
import { checkProject } from "./app";

export type McpOptions = {
	root: string;
	lines?: AsyncIterable<string>;
	write?: (line: string) => void;
};

function inside(root: string, path: string) {
	const base = realpathSync(root);
	try {
		const real = realpathSync(path);
		return real === base || real.startsWith(`${base}/`);
	} catch {
		return false;
	}
}

export async function startMcp(options: McpOptions) {
	const root = resolve(options.root);
	const handlers: McpHandlers = {
		dialogContext: async () => ({
			text: "Dialog context is not available from the installed CLI; use project_check.",
			isError: true,
		}),
		confirmationContext: async () => ({
			text: "Confirmation context needs the XPRAX checkout; use project_check.",
			isError: true,
		}),
		extraTools: [
			tool(
				"project_check",
				"Read-only XPRAX check of a project inside the served root.",
				{ path: { type: "string" } },
			),
		],
		extra: {
			project_check: async (args) => {
				const keys = Object.keys(args);
				if (
					keys.some((key) => key !== "path") ||
					(args.path !== undefined && typeof args.path !== "string")
				)
					return error(-32602, "Invalid path");
				const path = resolve(root, (args.path as string | undefined) ?? ".");
				if (path !== root && !path.startsWith(`${root}/`))
					return error(-32602, "Path escapes the served root");
				if (!inside(root, path))
					return error(-32602, "Path escapes the served root");
				try {
					const result = await checkProject({ root: path });
					return content(JSON.stringify(result));
				} catch (failure) {
					return content(
						failure instanceof Error ? failure.message : String(failure),
						true,
					);
				}
			},
		},
	};
	await serve(
		options.lines ?? createInterface({ input: process.stdin }),
		options.write ?? ((line) => console.log(line)),
		handlers,
		{ name: "xprax", version },
	);
}
