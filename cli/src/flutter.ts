import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import {
	type Adapter,
	type AdapterResult,
	adapterContractVersion,
	type Fact,
	type Gap,
	type Target,
} from "./contract";

/** The supported widget pattern is documented in docs/flutter-static.md. */
const dynamic = /Theme\.of|Colors\.|ColorScheme|MediaQuery|DefaultTextStyle/;

/**
 * Marks every character that is Dart code, so comments and string contents can
 * never be mistaken for structure, colors or widget names.
 */
function codeMask(source: string): boolean[] {
	const mask = new Array<boolean>(source.length).fill(true);
	let index = 0;
	const blank = (from: number, to: number) => {
		for (let at = from; at < to; at++) mask[at] = false;
	};
	while (index < source.length) {
		const char = source[index];
		const next = source[index + 1];
		if (char === "/" && next === "/") {
			const end = source.indexOf("\n", index);
			const stop = end < 0 ? source.length : end;
			blank(index, stop);
			index = stop;
			continue;
		}
		if (char === "/" && next === "*") {
			const end = source.indexOf("*/", index + 2);
			const stop = end < 0 ? source.length : end + 2;
			blank(index, stop);
			index = stop;
			continue;
		}
		if (char === "'" || char === '"') {
			const triple = source.slice(index, index + 3) === char.repeat(3);
			const quote = triple ? char.repeat(3) : char;
			let at = index + quote.length;
			blank(index, at);
			while (at < source.length) {
				if (source[at] === "\\") {
					at += 2;
					continue;
				}
				if (source.startsWith(quote, at)) {
					at += quote.length;
					break;
				}
				if (!triple && source[at] === "\n") break;
				at++;
			}
			const stop = Math.min(at, source.length);
			blank(index, stop);
			index = stop;
			continue;
		}
		index++;
	}
	return mask;
}

type Span = {
	open: number;
	close: number;
	callee: string;
	parent?: Span;
};

function calleeBefore(source: string, mask: boolean[], open: number) {
	const end = open;
	let start = open;
	while (start > 0 && /[\w.$]/.test(source[start - 1]) && mask[start - 1])
		start--;
	return source.slice(start, end);
}

/** Balanced brackets of one Dart file, with their enclosing span. */
function spans(source: string, mask: boolean[]): Span[] {
	const result: Span[] = [];
	const stack: { char: string; span: Span }[] = [];
	const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
	for (let index = 0; index < source.length; index++) {
		if (!mask[index]) continue;
		const char = source[index];
		if (char === "(" || char === "[" || char === "{") {
			const span: Span = {
				open: index,
				close: source.length,
				callee: char === "(" ? calleeBefore(source, mask, index) : "",
				parent: stack[stack.length - 1]?.span,
			};
			stack.push({ char, span });
			result.push(span);
		} else if (pairs[char]) {
			for (let at = stack.length - 1; at >= 0; at--) {
				if (stack[at].char === pairs[char]) {
					stack[at].span.close = index;
					stack.splice(at);
					break;
				}
			}
		}
	}
	return result;
}

function contains(span: Span, offset: number) {
	return span.open < offset && offset < span.close;
}

/** Direct named arguments of a constructor, ignoring nested argument lists. */
function namedArgs(source: string, mask: boolean[], span: Span) {
	const args = new Map<string, string>();
	let index = span.open + 1;
	while (index < span.close) {
		const char = source[index];
		if (!mask[index]) {
			index++;
			continue;
		}
		if (char === "(" || char === "[" || char === "{") {
			let depth = 0;
			for (; index < span.close; index++) {
				if (!mask[index]) continue;
				if (
					source[index] === "(" ||
					source[index] === "[" ||
					source[index] === "{"
				)
					depth++;
				else if (
					source[index] === ")" ||
					source[index] === "]" ||
					source[index] === "}"
				) {
					depth--;
					if (!depth) {
						index++;
						break;
					}
				}
			}
			continue;
		}
		const name = /^[A-Za-z_]\w*/.exec(source.slice(index, index + 80));
		if (name) {
			let at = index + name[0].length;
			while (at < span.close && /\s/.test(source[at])) at++;
			if (source[at] === ":") {
				let end = at + 1;
				let depth = 0;
				for (; end < span.close; end++) {
					if (!mask[end]) continue;
					const value = source[end];
					if (value === "(" || value === "[" || value === "{") depth++;
					else if (value === ")" || value === "]" || value === "}") depth--;
					else if (value === "," && depth === 0) break;
				}
				args.set(name[0], source.slice(at + 1, end).trim());
				index = end + 1;
				continue;
			}
			index = at;
			continue;
		}
		index++;
	}
	return args;
}

function lineAt(source: string, offset: number) {
	const before = source.slice(0, offset);
	const lines = before.split("\n");
	return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}
function dartFiles(root: string) {
	const lib = join(root, "lib");
	if (!existsSync(lib)) return [];
	const files: string[] = [];
	function walk(dir: string) {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			if (entry.name.startsWith(".")) continue;
			const path = join(dir, entry.name);
			if (entry.isDirectory()) walk(path);
			else if (entry.isFile() && entry.name.endsWith(".dart")) files.push(path);
		}
	}
	walk(lib);
	return files.sort();
}
function channel(value: string) {
	const alpha = Number.parseInt(value.slice(0, 2), 16);
	const hex = `#${value.slice(2).toLowerCase()}`;
	return { alpha, hex };
}

type Surface =
	| { kind: "color"; hex: string; alpha: number }
	| { kind: "dynamic"; summary: string }
	| { kind: "missing" };

const backgroundArgs: Record<string, string> = {
	ColoredBox: "color",
	Container: "color",
	DecoratedBox: "color",
	Material: "color",
	Card: "color",
	Scaffold: "backgroundColor",
};

function parseSurface(value: string | undefined): Surface {
	if (!value) return { kind: "missing" };
	if (dynamic.test(value))
		return { kind: "dynamic", summary: "Surface uses a dynamic theme value" };
	const match = /^(?:const\s+)?Color\(0x([0-9a-fA-F]{8})\)$/.exec(value.trim());
	if (!match)
		return { kind: "dynamic", summary: `Unsupported surface color: ${value}` };
	const parsed = channel(match[1]);
	return { kind: "color", hex: parsed.hex, alpha: parsed.alpha };
}

export const flutterAdapter: Adapter = {
	id: "flutter",
	version: "2",
	contractVersion: adapterContractVersion,
	supports: (target) => target.kind === "flutter",
	async extract(target): Promise<AdapterResult> {
		const facts: Fact[] = [];
		const gaps: Gap[] = [];
		let checked = 0;
		const add = (
			file: string,
			offset: number,
			kind: Gap["kind"],
			summary: string,
		) => {
			const at = lineAt(readFileSync(file, "utf8"), offset);
			gaps.push({
				id: `flutter:${relative(target.root, file)}:${at.line}:${at.column}:${kind}`,
				ruleId: "flutter.text-contrast",
				target: target.id,
				source: {
					file: relative(target.root, file),
					line: at.line,
					column: at.column,
				},
				kind,
				summary,
				consequence: "Contrast for this widget is unverified.",
				verification:
					"Use a constant TextStyle or provide widget-host evidence.",
			});
		};
		const files = dartFiles(target.root);
		if (!files.length)
			gaps.push({
				id: `flutter:${target.id}:lib`,
				target: target.id,
				kind: "unreadable",
				summary: "No Dart sources under lib/",
				verification: "Add lib/*.dart or run flutter test in adapters/flutter.",
			});
		for (const file of files) {
			const source = readFileSync(file, "utf8");
			const mask = codeMask(source);
			const tree = spans(source, mask);
			for (const match of source.matchAll(/Text\(\s*(['"])([^'"]*)\1/g)) {
				const text = match[2];
				const offset = match.index ?? 0;
				if (!mask[offset]) continue;
				if (text.includes("$")) {
					add(file, offset, "dynamic", "Text is not a constant literal");
					continue;
				}
				const open = offset + match[0].indexOf("(");
				const textSpan = tree.find((span) => span.open === open);
				if (!textSpan) {
					add(file, offset, "missing-evidence", "Unbalanced Text constructor");
					continue;
				}
				const args = namedArgs(source, mask, textSpan);
				const styleSpan = tree.find(
					(span) =>
						span.callee === "TextStyle" &&
						span.open > textSpan.open &&
						span.close < textSpan.close,
				);
				if (!args.has("style") && !styleSpan) {
					add(file, offset, "missing-evidence", "No explicit TextStyle");
					continue;
				}
				const style = styleSpan
					? namedArgs(source, mask, styleSpan)
					: new Map<string, string>();
				const inkValue = style.get("color");
				if (!inkValue) {
					add(file, offset, "missing-evidence", "No constant text color");
					continue;
				}
				if (dynamic.test(inkValue)) {
					add(file, offset, "dynamic", "Text style uses a dynamic theme value");
					continue;
				}
				const inkMatch = /^(?:const\s+)?Color\(0x([0-9a-fA-F]{8})\)$/.exec(
					inkValue.trim(),
				);
				if (!inkMatch) {
					add(file, offset, "missing-evidence", "No constant text color");
					continue;
				}
				// Own TextStyle background wins, then the nearest enclosing widget
				// that actually paints one. A sibling color is never a surface.
				let surface = parseSurface(style.get("backgroundColor"));
				if (surface.kind === "missing") {
					const ancestors = tree
						.filter((span) => contains(span, offset))
						.sort((a, b) => b.open - a.open);
					for (const ancestor of ancestors) {
						const name = backgroundArgs[ancestor.callee];
						if (!name) continue;
						const value = namedArgs(source, mask, ancestor).get(name);
						if (!value) continue;
						surface = parseSurface(value);
						if (surface.kind !== "missing") break;
					}
				}
				if (surface.kind === "dynamic") {
					add(file, offset, "dynamic", surface.summary);
					continue;
				}
				if (surface.kind === "missing") {
					add(file, offset, "missing-evidence", "No constant surface color");
					continue;
				}
				checked++;
				const foreground = channel(inkMatch[1]);
				if (foreground.alpha !== 255 || surface.alpha !== 255) {
					add(file, offset, "dynamic", "Alpha colors are not composited");
					continue;
				}
				const at = lineAt(source, offset);
				facts.push({
					kind: "text-contrast",
					target: target.id,
					text: foreground.hex,
					surface: surface.hex,
					textSize: "normal",
					source: {
						file: relative(target.root, file),
						line: at.line,
						column: at.column,
					},
					applicability: "Flutter Text on an opaque solid surface",
					evidenceOrigin: "static-source",
					cause: "literal",
				});
			}
		}
		return { facts, gaps, checked, inputs: files };
	},
};
