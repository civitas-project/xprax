import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import {
	type Adapter,
	type AdapterResult,
	adapterContractVersion,
	type Fact,
	type Gap,
	type Target,
} from "./contract";
import {
	cascade,
	type Declaration,
	type ElementInfo,
	parseColor,
	parseCss,
	parseInlineStyle,
	type Rule,
} from "./css";
import { attrs, elementInfo, scanHtml } from "./html";

const canvas = "#ffffff";

function inside(root: string, path: string) {
	const base = realpathSync(root);
	try {
		const real = realpathSync(path);
		return real === base || real.startsWith(`${base}/`);
	} catch {
		return false;
	}
}

function gap(
	target: Target,
	file: string,
	line: number,
	column: number,
	element: string,
	kind: Gap["kind"],
	summary: string,
): Gap {
	const source = { file: relative(target.root, file), line, column, element };
	return {
		id: `web:${source.file}:${line}:${column}:${kind}`,
		ruleId: "web.text-contrast",
		target: target.id,
		source,
		kind,
		summary,
		consequence: "Contrast for this text is unverified.",
		verification: "Resolve the value or provide runtime evidence.",
	};
}

function resolveVars(
	value: string,
	properties: Map<string, string>,
	depth = 0,
): { value?: string; missing?: string } {
	if (depth > 12) return { missing: "recursive custom property" };
	const match = /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/.exec(value);
	if (!match) return { value };
	const replaced = resolveVars(
		properties.get(match[1]) ?? match[2] ?? "",
		properties,
		depth + 1,
	);
	if (replaced.missing) return replaced;
	return resolveVars(
		value.slice(0, match.index) +
			(replaced.value ?? "") +
			value.slice(match.index + match[0].length),
		properties,
		depth + 1,
	);
}

type Computed = {
	element: ElementInfo;
	winners: ReturnType<typeof cascade>;
	background?: string;
	display?: string;
	visibility?: string;
	opacity?: string;
};

function font(text: string | undefined, inherited: number, root = 16) {
	if (!text) return undefined;
	const size = /(\d+(?:\.\d+)?)(px|rem|em|%|pt)/i.exec(text);
	if (!size) return undefined;
	const value = Number.parseFloat(size[1]);
	const unit = size[2].toLowerCase();
	if (unit === "px") return value;
	if (unit === "pt") return (value * 4) / 3;
	if (unit === "rem") return value * root;
	if (unit === "%") return inherited * (value / 100);
	return inherited * value;
}

function fontWeight(text: string | undefined) {
	if (!text) return undefined;
	if (text.trim() === "bold") return 700;
	if (text.trim() === "normal") return 400;
	const value = Number.parseInt(text, 10);
	return Number.isFinite(value) ? value : undefined;
}

export const webAdapter: Adapter = {
	id: "web",
	version: "1",
	contractVersion: adapterContractVersion,
	supports: (target) => target.kind === "web",
	async extract(target): Promise<AdapterResult> {
		const facts: Fact[] = [];
		const gaps: Gap[] = [];
		const inputs = new Set<string>();
		let checked = 0;
		for (const file of target.files) {
			inputs.add(file);
			let source: string;
			try {
				source = readFileSync(file, "utf8");
			} catch {
				gaps.push(
					gap(target, file, 1, 1, "", "unreadable", "Cannot read file"),
				);
				continue;
			}
			const scan = scanHtml(source);
			const rules: Rule[] = [];
			for (const style of scan.styles) {
				const parsed = parseCss(style.css, style.line);
				rules.push(...parsed.rules);
			}
			for (const link of scan.links) {
				if (
					!link.href ||
					/^(?:[a-z]+:)?\/\//i.test(link.href) ||
					link.href.startsWith("data:")
				) {
					gaps.push(
						gap(
							target,
							file,
							link.line,
							1,
							"link",
							"unsupported",
							`External stylesheet not fetched: ${link.href}`,
						),
					);
					continue;
				}
				const path = resolve(dirname(file), link.href.split(/[?#]/)[0]);
				if (!inside(target.root, path) || !existsSync(path)) {
					gaps.push(
						gap(
							target,
							file,
							link.line,
							1,
							"link",
							"unreadable",
							`Linked stylesheet is outside the project or missing: ${link.href}`,
						),
					);
					continue;
				}
				rules.push(...parseCss(readFileSync(path, "utf8")).rules);
				inputs.add(path);
			}
			for (const item of scan.texts) {
				const meta = scan.meta.get(item.parent);
				if (!meta) continue;
				const parentAttrs = attrs(item.parent);
				const chain = [...meta.ancestors, item.parent];
				if (
					chain.some((element) =>
						["script", "style", "template", "title", "head"].includes(
							element.tagName,
						),
					)
				)
					continue;
				const computed: Computed[] = [];
				const properties = new Map<string, string>();
				let color = "#000000";
				let size = 16;
				let weight = 400;
				let hidden = false;
				let uncertain: string | undefined;
				for (const element of chain) {
					const info = elementInfo(element);
					const ancestorInfo =
						scan.meta.get(element)?.ancestors.map(elementInfo) ?? [];
					const { map, locations } = attrs(element);
					const inline: Declaration[] = map.style
						? parseInlineStyle(
								map.style,
								locations.style?.line ?? meta.line,
								locations.style?.column ?? meta.column,
							)
						: [];
					for (const declaration of inline)
						if (declaration.important)
							uncertain = `!important ignored at ${declaration.property}`;
					const winners = cascade(rules, info, ancestorInfo, inline);
					const entry: Computed = {
						element: info,
						winners,
						display: winners.get("display")?.value,
						visibility: winners.get("visibility")?.value,
						opacity: winners.get("opacity")?.value,
						background:
							winners.get("background-color")?.value ??
							winners.get("background")?.value,
					};
					computed.push(entry);
					if (map.hidden !== undefined) hidden = true;
					if (entry.display === "none" || entry.visibility === "hidden")
						hidden = true;
					if (entry.opacity && Number.parseFloat(entry.opacity) < 1)
						uncertain = `opacity ${entry.opacity} not composited`;
					for (const [property, winner] of winners)
						if (property.startsWith("--")) {
							const resolved = resolveVars(winner.value, properties);
							if (resolved.value) properties.set(property, resolved.value);
						}
					const ink = winners.get("color");
					if (ink) {
						const resolved = resolveVars(ink.value, properties);
						if (resolved.missing)
							uncertain = `Custom property ${resolved.missing} is not resolvable`;
						else {
							const parsed = parseColor(resolved.value ?? "");
							if (parsed.unsupported) uncertain = parsed.unsupported;
							else if (parsed.alpha < 1)
								uncertain = `Alpha text color ${resolved.value} not composited`;
							else if (parsed.hex) color = parsed.hex;
						}
					}
					const shorthand = winners.get("font")?.value;
					const resolvedSize =
						font(winners.get("font-size")?.value, size) ??
						font(shorthand, size);
					if (resolvedSize !== undefined) size = resolvedSize;
					const resolvedWeight =
						fontWeight(winners.get("font-weight")?.value) ??
						fontWeight(/^\s*(\d{3}|bold|normal)/.exec(shorthand ?? "")?.[1]);
					if (resolvedWeight !== undefined) weight = resolvedWeight;
					const important = [...winners.values()].find(
						(winner) => winner.declaration.important,
					);
					if (important)
						uncertain = `!important at ${important.declaration.property}`;
				}
				if (hidden) continue;
				checked++;
				const line = item.line;
				const column = item.column;
				if (uncertain) {
					gaps.push(
						gap(target, file, line, column, meta.path, "dynamic", uncertain),
					);
					continue;
				}
				let surface: string | undefined;
				let dynamic = false;
				for (const entry of [...computed].reverse()) {
					if (!entry.background) continue;
					if (/gradient|url\(/i.test(entry.background)) {
						dynamic = true;
						break;
					}
					const token =
						/#[0-9a-f]{3,8}|rgba?\([^)]*\)|\b(?:black|white|transparent)\b/i.exec(
							entry.background,
						)?.[0];
					const parsed = parseColor(token ?? entry.background);
					if (parsed.unsupported) {
						dynamic = true;
						break;
					}
					if (parsed.alpha === 0) continue;
					if (parsed.alpha < 1) {
						dynamic = true;
						break;
					}
					if (parsed.hex) surface = parsed.hex;
					break;
				}
				if (
					dynamic ||
					(!surface &&
						computed.some(
							(entry) =>
								entry.background && /gradient|url\(/i.test(entry.background),
						))
				) {
					gaps.push(
						gap(
							target,
							file,
							line,
							column,
							meta.path,
							"dynamic",
							"Background is not a provable opaque solid color",
						),
					);
					continue;
				}
				surface ??= canvas;
				const large = size >= 24 || (size >= 18.66 && weight >= 700);
				const literal =
					computed.length === 1 &&
					computed[0].winners.get("color")?.inline === true &&
					computed[0].winners.get("background-color")?.inline === true;
				let repair: Fact["repair"];
				const winner = computed[computed.length - 1].winners.get("color");
				const styleLocation = parentAttrs.locations.style;
				if (
					winner?.inline &&
					styleLocation &&
					/^#[0-9a-f]{6}$/i.test(winner.value)
				) {
					const raw = source.slice(
						styleLocation.startOffset,
						styleLocation.endOffset,
					);
					const equals = raw.indexOf("=");
					const quote = raw[equals + 1];
					const valueStart =
						styleLocation.startOffset +
						equals +
						1 +
						(quote === '"' || quote === "'" ? 1 : 0);
					const pattern = /(?:^|;)\s*color\s*:\s*([^;]+)/gi;
					const style = parentAttrs.map.style ?? "";
					let match = pattern.exec(style);
					while (match) {
						const value = match[1].trim();
						if (value !== winner.value) {
							match = pattern.exec(style);
							continue;
						}
						const offset =
							match.index +
							match[0].indexOf(match[1]) +
							match[1].indexOf(value);
						const start = valueStart + offset;
						if (source.slice(start, start + value.length) === value)
							repair = {
								start,
								end: start + value.length,
								before: value,
							};
						break;
					}
				}
				facts.push({
					kind: "text-contrast",
					target: target.id,
					text: color,
					surface,
					textSize: large ? "large" : "normal",
					source: {
						file: relative(target.root, file),
						line,
						column,
						element: meta.path,
					},
					applicability: `${large ? "Large" : "Normal"} text on an opaque solid background`,
					evidenceOrigin: "static-source",
					cause: literal ? "literal" : "cascaded",
					repair,
				});
			}
		}
		return { facts, gaps, checked, inputs: [...inputs] };
	},
};
