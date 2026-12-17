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
export function tool(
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
export const tools = [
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
].map((item) => ({ ...item, annotations: { readOnlyHint: true } }));

export function object(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function error(code: number, message: string) {
	return { error: { code, message } };
}
export function content(text: string, isError = false) {
	return { result: { content: [{ type: "text", text }], isError } };
}

export type ContextHandler = () => Promise<{ text: string; isError?: boolean }>;
export type ToolHandler = (
	args: Record<string, unknown>,
) => Promise<ReturnType<typeof content> | ReturnType<typeof error>>;
export type McpHandlers = {
	dialogContext: ContextHandler;
	confirmationContext: ContextHandler;
	extraTools?: unknown[];
	extra?: Record<string, ToolHandler>;
};
export function toolDefinitions(handlers: McpHandlers) {
	return [...tools, ...(handlers.extraTools ?? [])];
}

export async function call(
	request: Record<string, unknown>,
	handlers: McpHandlers,
) {
	const { name, arguments: args = {} } = request;
	if (!object(args)) return error(-32602, "Expected object arguments");
	if (typeof name === "string" && handlers.extra?.[name])
		return handlers.extra[name](args);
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
	if (name === "dialog_context" && !count) {
		const { text, isError } = await handlers.dialogContext();
		return content(text, isError);
	}
	if (name === "confirmation_context" && !count) {
		const { text, isError } = await handlers.confirmationContext();
		return content(text, isError);
	}
	return error(-32602, "Unknown tool or invalid arguments");
}

export async function dispatch(
	method: string,
	params: unknown = {},
	handlers: McpHandlers,
	serverInfo: { name: string; version: string },
) {
	if (!object(params)) return error(-32602, "Invalid params");
	switch (method) {
		case "initialize":
			return {
				result: {
					protocolVersion: "2025-06-18",
					capabilities: { tools: {} },
					serverInfo,
				},
			};
		case "ping":
			return { result: {} };
		case "tools/list":
			return { result: { tools: toolDefinitions(handlers) } };
		case "tools/call":
			return call(params, handlers);
		default:
			return error(-32601, "Method not found");
	}
}

/** Serve line-delimited JSON-RPC on an async line source, answering only requests. */
export async function serve(
	lines: AsyncIterable<string>,
	write: (line: string) => void,
	handlers: McpHandlers,
	serverInfo: { name: string; version: string },
) {
	for await (const line of lines) {
		let request: unknown;
		try {
			request = JSON.parse(line);
		} catch {
			write(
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
			write(
				JSON.stringify({
					jsonrpc: "2.0",
					id: null,
					...error(-32600, "Invalid request"),
				}),
			);
			continue;
		}
		if ("id" in request)
			write(
				JSON.stringify({
					jsonrpc: "2.0",
					id: request.id,
					...(await dispatch(
						request.method,
						request.params,
						handlers,
						serverInfo,
					)),
				}),
			);
	}
}
