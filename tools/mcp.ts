import { createInterface } from "node:readline";
import { version } from "../package.json";
import {
	alphaContrast,
	contrast,
	evaluatePair,
	gradientContrast,
	identityPalette,
} from "../packages/analyzer";
import { proposeTokens } from "./proposal";

const color = { type: "string", pattern: "^#[0-9a-fA-F]{6}$" };
const documentText = { type: "string" };
function tool(
	name: string,
	description: string,
	properties: Record<string, unknown>,
) {
	return {
		name,
		description,
		inputSchema: {
			type: "object",
			properties,
			required: Object.keys(properties),
			additionalProperties: false,
		},
	};
}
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
	tool(
		"text_contrast_v1",
		"Review normal text contrast with input identity and unrounded verdict.",
		{ text: color, surface: color },
	),
	tool("alpha_contrast", "Composite #RRGGBBAA text over opaque sRGB.", {
		text: { type: "string", pattern: "^#[0-9a-fA-F]{8}$" },
		surface: color,
	}),
	tool(
		"gradient_contrast",
		"Bound contrast over continuous encoded sRGB segments.",
		{ text: color, stops: { type: "array", items: color, minItems: 2 } },
	),
	tool("identity_palette", "Test exact membership in supplied palette.", {
		color,
		palette: { type: "array", items: color, minItems: 1 },
	}),
	tool(
		"propose_tokens",
		"Preview token conversion from document strings, never paths.",
		{
			authority: { type: "string", enum: ["kdl", "dtcg"] },
			source: documentText,
			destination: documentText,
			baseDtcg: documentText,
		},
	),
	tool(
		"confirmation_context",
		"Review local Atlas confirmation observations.",
		{},
	),
].map((tool) => ({ ...tool, annotations: { readOnlyHint: true } }));

function object(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function error(code: number, message: string) {
	return { error: { code, message } };
}
function content(text: string, isError = false) {
	return { result: { content: [{ type: "text", text }], isError } };
}

async function call({ name, arguments: args = {} }: Record<string, unknown>) {
	if (!object(args)) return error(-32602, "Expected object arguments");
	const count = Object.keys(args).length;
	try {
		if (
			name === "propose_tokens" &&
			count === 4 &&
			(args.authority === "kdl" || args.authority === "dtcg") &&
			typeof args.source === "string" &&
			typeof args.destination === "string" &&
			typeof args.baseDtcg === "string"
		)
			return content(
				JSON.stringify(
					await proposeTokens(
						args.authority,
						args.source,
						args.destination,
						args.baseDtcg,
					),
				),
			);
		if (count === 2) {
			if (
				name === "gradient_contrast" &&
				typeof args.text === "string" &&
				Array.isArray(args.stops)
			)
				return content(JSON.stringify(gradientContrast(args.text, args.stops)));
			if (
				name === "identity_palette" &&
				typeof args.color === "string" &&
				Array.isArray(args.palette)
			)
				return content(
					JSON.stringify(identityPalette(args.color, args.palette)),
				);
			if (
				name === "alpha_contrast" &&
				typeof args.text === "string" &&
				typeof args.surface === "string"
			)
				return content(JSON.stringify(alphaContrast(args.text, args.surface)));
		}
	} catch {
		return error(-32602, "Invalid tool input");
	}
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
	if ((name !== "dialog_context" && name !== "confirmation_context") || count)
		return error(-32602, "Unknown tool or invalid arguments");
	try {
		// Load rules in a fresh process so their definitions match the files being hashed.
		const run = Bun.spawnSync([
			process.execPath,
			`${import.meta.dir}/cli.ts`,
			"context",
			name === "dialog_context" ? "dialog" : "confirmation",
		]);
		const text = run.stdout.toString().trim();
		const data = JSON.parse(text);
		if ([0, 1, 2].includes(run.exitCode) && data.exit === run.exitCode)
			return content(text);
	} catch {
		/* Missing or invalid CLI output. */
	}
	return content(
		name === "dialog_context"
			? "Could not read dialog context"
			: "Could not read confirmation context",
		true,
	);
}

function dispatch(method: string, params: unknown = {}) {
	if (!object(params)) return error(-32602, "Invalid params");
	switch (method) {
		case "initialize":
			return {
				result: {
					protocolVersion: "2025-06-18",
					capabilities: { tools: {} },
					serverInfo: { name: "xprax", version },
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
				...(await dispatch(request.method, request.params)),
			}),
		);
}
