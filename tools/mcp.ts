import { createInterface } from "node:readline";
import { contrast, evaluatePair } from "../packages/analyzer";

const color = { type: "string", pattern: "^#[0-9a-fA-F]{6}$" };
const tools = [
	{
		name: "dialog_context",
		description: "Read current dialog evidence, rules and gaps.",
		inputSchema: {
			type: "object",
			properties: {},
			additionalProperties: false,
		},
	},
	{
		name: "contrast",
		description: "Check opaque text and surface colors against 4.5:1.",
		inputSchema: {
			type: "object",
			properties: { text: color, surface: color },
			required: ["text", "surface"],
			additionalProperties: false,
		},
	},
].map((tool) => ({ ...tool, annotations: { readOnlyHint: true } }));
tools.push({
	...tools[1],
	name: "text_contrast_v1",
	description:
		"Review normal text contrast with input identity and unrounded verdict.",
});

function object(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function error(code: number, message: string) {
	return { error: { code, message } };
}
function content(text: string, isError = false) {
	return { result: { content: [{ type: "text", text }], isError } };
}

function call({ name, arguments: args = {} }: Record<string, unknown>) {
	if (!object(args)) return error(-32602, "Expected object arguments");
	const count = Object.keys(args).length;
	if (
		(name === "contrast" || name === "text_contrast_v1") &&
		count === 2 &&
		typeof args.text === "string" &&
		typeof args.surface === "string"
	) {
		try {
			return content(
				JSON.stringify(
					name === "contrast"
						? contrast(args.text, args.surface)
						: evaluatePair(args),
				),
			);
		} catch {
			return error(-32602, "Expected opaque #RRGGBB colors");
		}
	}
	if (name !== "dialog_context" || count)
		return error(-32602, "Unknown tool or invalid arguments");
	try {
		const run = Bun.spawnSync([
			process.execPath,
			`${import.meta.dir}/cli.ts`,
			"context",
			"dialog",
		]);
		const text = run.stdout.toString().trim();
		const data = JSON.parse(text);
		if ([0, 1, 2].includes(run.exitCode) && data.exit === run.exitCode)
			return content(text);
	} catch {
		/* Missing or invalid CLI output. */
	}
	return content("Could not read dialog context", true);
}

function dispatch(method: string, params: unknown = {}) {
	if (!object(params)) return error(-32602, "Invalid params");
	switch (method) {
		case "initialize":
			return {
				result: {
					protocolVersion: "2025-06-18",
					capabilities: { tools: {} },
					serverInfo: { name: "xprax", version: "1.0.0" },
				},
			};
		case "ping":
			return { result: {} };
		case "tools/list":
			return { result: { tools } };
		case "tools/call":
			return call(params);
		default:
			return error(-32601, "Method not found");
	}
}

for await (const line of createInterface({ input: process.stdin })) {
	let request: unknown;
	try {
		request = JSON.parse(line);
	} catch {
		console.log(
			JSON.stringify({
				jsonrpc: "2.0",
				id: null,
				...error(-32700, "Parse error"),
			}),
		);
		continue;
	}
	if (
		!object(request) ||
		request.jsonrpc !== "2.0" ||
		typeof request.method !== "string" ||
		("id" in request &&
			typeof request.id !== "string" &&
			!Number.isSafeInteger(request.id))
	) {
		console.log(
			JSON.stringify({
				jsonrpc: "2.0",
				id: null,
				...error(-32600, "Invalid request"),
			}),
		);
		continue;
	}
	if ("id" in request)
		console.log(
			JSON.stringify({
				jsonrpc: "2.0",
				id: request.id,
				...dispatch(request.method, request.params),
			}),
		);
}
