import { contrast } from "../packages/analyzer";
import { hex } from "./index";

type Result = {
	id: string;
	status: "pass" | "fail" | "incomplete" | "unsupported" | "invalid";
	diagnostic: string | null;
	ratio: number | null;
};
function record(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function evaluate(input: unknown): Result {
	const text = record(input) && record(input.text) ? input.text : null;
	const id = typeof text?.id === "string" ? text.id : "";
	const stop = (
		diagnostic: string,
		status: Result["status"] = "invalid",
	): Result => ({ id, status, diagnostic, ratio: null });
	if (
		!record(input) ||
		input.version !== 1 ||
		!record(input.tokens) ||
		!text ||
		!id ||
		text.kind !== "text" ||
		(text.role !== null && typeof text.role !== "string")
	)
		return stop("malformed");
	const tokens = input.tokens;
	const colors = new Map<string, string>();
	for (const start of [
		text.foreground,
		text.background,
		...Object.keys(tokens),
	]) {
		let key: unknown = start;
		const seen = new Set<string>();
		while (true) {
			if (typeof key !== "string" || !key || !Object.hasOwn(tokens, key))
				return stop("missing-reference");
			if (seen.has(key)) return stop("alias-cycle");
			if (colors.has(key)) break;
			seen.add(key);
			const leaf: unknown = tokens[key];
			if (!record(leaf)) return stop("malformed");
			if (leaf.type === "gradient") return stop("gradient", "unsupported");
			if (leaf.type !== "color") return stop("malformed");
			if (typeof leaf.value === "string") {
				key = leaf.value;
				continue;
			}
			try {
				colors.set(key, hex(leaf.value as Parameters<typeof hex>[0]).value);
			} catch {
				return stop("malformed");
			}
			break;
		}
		const color = colors.get(key);
		if (!color) return stop("malformed");
		for (const alias of seen) colors.set(alias, color);
	}
	if (text.role !== "normal") return stop("unknown-role", "incomplete");
	const fg = colors.get(String(text.foreground)),
		bg = colors.get(String(text.background));
	if (!fg || !bg) return stop("missing-reference");
	const { pass, ratio } = contrast(fg, bg);
	return { id, status: pass ? "pass" : "fail", diagnostic: null, ratio };
}
