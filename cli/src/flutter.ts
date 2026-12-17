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
function balanced(source: string, open: number) {
	let depth = 0;
	for (let index = open; index < source.length; index++) {
		if (source[index] === "(") depth++;
		if (source[index] === ")") {
			depth--;
			if (!depth) return source.slice(open + 1, index);
		}
	}
	return source.slice(open + 1);
}
function channel(value: string) {
	const alpha = Number.parseInt(value.slice(0, 2), 16);
	const hex = `#${value.slice(2).toLowerCase()}`;
	return { alpha, hex };
}

export const flutterAdapter: Adapter = {
	id: "flutter",
	version: "1",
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
			for (const match of source.matchAll(/Text\(\s*(['"])([^'"]*)\1/g)) {
				const text = match[2];
				const offset = match.index ?? 0;
				if (text.includes("$")) {
					add(file, offset, "dynamic", "Text is not a constant literal");
					continue;
				}
				const end = source.indexOf(";", offset);
				const statement = source.slice(offset, end < 0 ? offset + 400 : end);
				const style = /style:\s*(?:const\s+)?TextStyle\(/.exec(statement);
				if (!style) {
					add(file, offset, "missing-evidence", "No explicit TextStyle");
					continue;
				}
				const block = balanced(statement, style.index + style[0].length - 1);
				if (dynamic.test(block)) {
					add(file, offset, "dynamic", "Text style uses a dynamic theme value");
					continue;
				}
				const ink =
					/(?:^|[,(\s])color:\s*(?:const\s+)?Color\(0x([0-9a-fA-F]{8})\)/.exec(
						block,
					);
				if (!ink) {
					add(file, offset, "missing-evidence", "No constant text color");
					continue;
				}
				const surfaceMatch =
					/backgroundColor:\s*(?:const\s+)?Color\(0x([0-9a-fA-F]{8})\)/.exec(
						block,
					) ??
					/(?:ColoredBox|Container)\([^;]*?color:\s*(?:const\s+)?Color\(0x([0-9a-fA-F]{8})\)/.exec(
						source.slice(Math.max(0, offset - 300), offset),
					);
				if (!surfaceMatch) {
					add(file, offset, "missing-evidence", "No constant surface color");
					continue;
				}
				checked++;
				const foreground = channel(ink[1]);
				const background = channel(surfaceMatch[1]);
				if (foreground.alpha !== 255 || background.alpha !== 255) {
					add(file, offset, "dynamic", "Alpha colors are not composited");
					continue;
				}
				const at = lineAt(source, offset);
				facts.push({
					kind: "text-contrast",
					target: target.id,
					text: foreground.hex,
					surface: background.hex,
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
