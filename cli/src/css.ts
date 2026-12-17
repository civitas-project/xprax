export type Compound = {
	tag?: string;
	id?: string;
	classes: string[];
};
export type Selector = { compounds: Compound[] };
export type Declaration = {
	property: string;
	value: string;
	line: number;
	column: number;
	important: boolean;
};
export type Rule = {
	selectors: Selector[];
	declarations: Declaration[];
	line: number;
};
export type ElementInfo = {
	tag: string;
	id?: string;
	classes: string[];
};

function position(source: string, offset: number, startLine: number) {
	const before = source.slice(0, offset);
	const lines = before.split("\n");
	return {
		line: startLine + lines.length - 1,
		column: lines[lines.length - 1].length + 1,
	};
}

function stripComments(source: string) {
	let out = source.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
		comment.replace(/[^\n]/g, " "),
	);
	out = out.replace(/(^|[^:])\/\/.*$/gm, (line) => line.replace(/[^\n]/g, " "));
	return out;
}

function parseSelector(text: string): Selector | undefined {
	const compounds: Compound[] = [];
	for (const part of text.trim().split(/\s+/)) {
		if (!part || part.includes(">") || part.includes("+") || part.includes("~"))
			return undefined;
		if (part.includes(":") && part !== ":root") return undefined;
		const compound: Compound = { classes: [] };
		const token = /^([a-z][\w-]*|\*)?((?:[.#][\w-]+)*)$/i.exec(
			part === ":root" ? "html" : part,
		);
		if (!token) return undefined;
		if (token[1] && token[1] !== "*") compound.tag = token[1].toLowerCase();
		for (const piece of token[2].match(/[.#][\w-]+/g) ?? []) {
			if (piece.startsWith("#")) compound.id = piece.slice(1);
			else compound.classes.push(piece.slice(1));
		}
		compounds.push(compound);
	}
	return compounds.length ? { compounds } : undefined;
}

export function parseCss(
	css: string,
	startLine = 1,
): { rules: Rule[]; limitations: string[] } {
	const source = stripComments(css);
	const rules: Rule[] = [];
	const limitations: string[] = [];
	let offset = 0;
	let selector = "";
	let declarations: Declaration[] = [];
	let declarationStart = -1;
	let depth = 0;
	let skipped = false;
	const push = (text: string, offset_: number) => {
		const value = text.trim();
		const at = position(source, offset_ + text.indexOf(value), startLine);
		const colon = value.indexOf(":");
		if (colon > 0)
			declarations.push({
				property: value.slice(0, colon).trim().toLowerCase(),
				value: value.slice(colon + 1).trim(),
				line: at.line,
				column: at.column,
				important: /!\s*important/i.test(value),
			});
	};
	for (let index = 0; index < source.length; index++) {
		const char = source[index];
		if (char === "{" && depth === 0) {
			selector = source.slice(offset, index).trim();
			offset = index + 1;
			declarations = [];
			declarationStart = -1;
			depth = 1;
			if (selector.startsWith("@")) {
				skipped = true;
				limitations.push(
					`At-rule not evaluated: ${selector.split(/[\s{]/)[0]}`,
				);
			} else skipped = false;
			continue;
		}
		if (char === "{" && depth > 0) {
			depth++;
			continue;
		}
		if (char === "}" && depth > 0) {
			depth--;
			if (depth === 0) {
				if (!skipped) {
					if (declarationStart >= 0)
						push(source.slice(declarationStart, index), declarationStart);
					const selectors = selector
						.split(",")
						.map((item) => parseSelector(item))
						.filter((item): item is Selector => Boolean(item));
					if (selectors.length) {
						const at = position(source, offset, startLine);
						rules.push({ selectors, declarations, line: at.line });
					} else limitations.push(`Unsupported selector: ${selector}`);
				}
				selector = "";
				offset = index + 1;
			}
			continue;
		}
		if (char === ";" && depth === 1) {
			if (declarationStart >= 0)
				push(source.slice(declarationStart, index), declarationStart);
			declarationStart = -1;
			continue;
		}
		if (depth === 1 && declarationStart < 0 && !/\s/.test(char))
			declarationStart = index;
	}
	if (depth !== 0) limitations.push("Unterminated CSS block");
	return { rules, limitations };
}

export function specificity(selector: Selector) {
	return selector.compounds.reduce(
		(total, compound) => {
			if (compound.id) total[0]++;
			total[1] += compound.classes.length;
			if (compound.tag) total[2]++;
			return total;
		},
		[0, 0, 0],
	);
}

function matchesCompound(compound: Compound, element: ElementInfo) {
	return (
		(!compound.tag || compound.tag === element.tag) &&
		(!compound.id || compound.id === element.id) &&
		compound.classes.every((name) => element.classes.includes(name))
	);
}

export function matches(
	selector: Selector,
	element: ElementInfo,
	ancestors: ElementInfo[],
) {
	const compounds = [...selector.compounds];
	const last = compounds.pop();
	if (!last || !matchesCompound(last, element)) return false;
	let index = ancestors.length - 1;
	for (let i = compounds.length - 1; i >= 0; i--) {
		let found = false;
		for (; index >= 0; index--)
			if (matchesCompound(compounds[i], ancestors[index])) {
				found = true;
				index--;
				break;
			}
		if (!found) return false;
	}
	return true;
}

export type Cascade = {
	value: string;
	rule: Rule;
	declaration: Declaration;
	order: number;
	inline: boolean;
	weight: number[];
};

export function cascade(
	rules: Rule[],
	element: ElementInfo,
	ancestors: ElementInfo[],
	inline: Declaration[] = [],
) {
	const winners = new Map<string, Cascade>();
	const consider = (
		order: number,
		declaration: Declaration,
		rule: Rule,
		inlineValue: boolean,
		weight: number[],
	) => {
		const current = winners.get(declaration.property);
		if (current) {
			if (current.declaration.important !== declaration.important) {
				if (!declaration.important) return;
			} else {
				const order_ = compare(weight, current.weight);
				if (order_ < 0) return;
				if (order_ === 0 && order < current.order) return;
			}
		}
		winners.set(declaration.property, {
			value: declaration.value,
			rule,
			declaration,
			order,
			inline: inlineValue,
			weight,
		});
	};
	rules.forEach((rule, order) => {
		for (const selector of rule.selectors)
			if (matches(selector, element, ancestors)) {
				for (const declaration of rule.declarations)
					consider(order, declaration, rule, false, specificity(selector));
				break;
			}
	});
	for (const declaration of inline)
		consider(
			Number.MAX_SAFE_INTEGER,
			declaration,
			{ selectors: [], declarations: inline, line: declaration.line },
			true,
			[1, 0, 0, 0],
		);
	return winners;
}
function compare(a: number[], b: number[]) {
	for (let i = 0; i < Math.max(a.length, b.length); i++) {
		const left = a[i] ?? 0;
		const right = b[i] ?? 0;
		if (left !== right) return left - right;
	}
	return 0;
}

export type Color = {
	hex?: string;
	alpha: number;
	unsupported?: string;
};
const named: Record<string, string> = {
	black: "#000000",
	white: "#ffffff",
	red: "#ff0000",
	transparent: "#000000",
};
export function parseColor(value: string): Color {
	const text = value.trim().toLowerCase();
	if (text === "transparent") return { hex: "#000000", alpha: 0 };
	if (named[text]) return { hex: named[text], alpha: 1 };
	const hex = /^#([\da-f]{3,8})$/i.exec(text);
	if (hex) {
		const digits = hex[1];
		if (digits.length === 3 || digits.length === 4)
			return {
				hex: `#${digits
					.slice(0, 3)
					.split("")
					.map((digit) => digit + digit)
					.join("")}`,
				alpha:
					digits.length === 4
						? Number.parseInt(digits[3] + digits[3], 16) / 255
						: 1,
			};
		if (digits.length === 6) return { hex: `#${digits}`, alpha: 1 };
		if (digits.length === 8)
			return {
				hex: `#${digits.slice(0, 6)}`,
				alpha: Number.parseInt(digits.slice(6), 16) / 255,
			};
	}
	const rgb = /^rgba?\(([^)]+)\)$/.exec(text);
	if (rgb) {
		const parts = rgb[1].split(/[\s,/]+/).filter(Boolean);
		if (parts.length === 3 || parts.length === 4) {
			const channels = parts
				.slice(0, 3)
				.map((part) =>
					part.endsWith("%")
						? Math.round((Number.parseFloat(part) / 100) * 255)
						: Number.parseInt(part, 10),
				);
			const alpha = parts.length === 4 ? Number.parseFloat(parts[3]) : 1;
			if (
				channels.every((n) => Number.isInteger(n) && n >= 0 && n <= 255) &&
				alpha >= 0 &&
				alpha <= 1
			)
				return {
					hex: `#${channels.map((n) => n.toString(16).padStart(2, "0")).join("")}`,
					alpha,
				};
		}
		return { alpha: 1, unsupported: `Unsupported color: ${value}` };
	}
	return { alpha: 1, unsupported: `Unsupported color: ${value}` };
}

export function parseInlineStyle(style: string, line: number, column: number) {
	const declarations: Declaration[] = [];
	for (const part of style.split(";")) {
		const colon = part.indexOf(":");
		if (colon < 0) continue;
		declarations.push({
			property: part.slice(0, colon).trim().toLowerCase(),
			value: part.slice(colon + 1).trim(),
			line,
			column,
			important: /!\s*important/i.test(part),
		});
	}
	return declarations;
}
