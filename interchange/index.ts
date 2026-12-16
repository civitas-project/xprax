import {
	format,
	getLocation,
	type Node,
	parse,
	type StoredLocation,
	Value,
} from "@bgotink/kdl";

type RGB = [number, number, number];
type Kind = "color" | "dimension";
type Token =
	| { type: "color"; value: RGB }
	| { type: "dimension"; value: number; unit: "px" | "rem" }
	| { type: "alias"; value: string; declared?: Kind }
	| { type: "group"; children: Table };
type Table = Record<string, Token & { description?: string }>;
type Origin = {
	origin: "explicit" | "unknown" | "inferred";
	span?: StoredLocation;
};
type Origins = Record<string, Origin>;
type Dict = Record<string, unknown>;
function check(ok: unknown, message: string): asserts ok {
	if (!ok) throw new Error(message);
}
function location(origin?: Origin) {
	const start = origin?.span?.start;
	return start ? ` at ${start.line}:${start.column}` : "";
}
function explicit(node: Node, index?: number): Origin {
	return {
		origin: "explicit",
		span: getLocation(index === undefined ? node : node.entries[index]),
	};
}
function string(value: unknown, path: string) {
	check(typeof value === "string" && value.length, `expected string: ${path}`);
	return value;
}
function name(value: unknown, path: string) {
	const id = string(value, path);
	check(
		!id.startsWith("$") && ![".", "{", "}"].some((c) => id.includes(c)),
		`invalid name ${id}`,
	);
	return id;
}
function args(node: Node, count: number, group = false, description = false) {
	const where = node.getName() + location(explicit(node));
	const values = node.getArguments();
	const props = node.entries.filter((e) => e.getName() !== null);
	check(
		values.length === count &&
			Boolean(node.children) === group &&
			!node.getTag() &&
			!node.entries.some((e) => e.getTag()),
		`invalid ${where}`,
	);
	check(
		!props.length ||
			(description &&
				props.length === 1 &&
				props[0].getName() === "description" &&
				typeof props[0].getValue() === "string" &&
				node.entries.at(-1) === props[0]),
		`unsupported property ${where}`,
	);
	return values;
}
function document(source: string) {
	const nodes = parse(source, { storeLocations: true }).nodes;
	const version = nodes[0]?.getName() === "version" ? nodes.shift() : undefined;
	if (version)
		check(
			args(version, 1)[0] === 1,
			`unsupported version${location(explicit(version))}`,
		);
	return {
		nodes,
		version: version
			? explicit(version, 0)
			: ({ origin: "inferred" } as Origin),
	};
}

export function readText(source: string) {
	const { nodes, version } = document(source);
	const root = nodes[0];
	check(
		nodes.length === 1 && root.getName() === "text",
		"expected exactly one text",
	);
	const id = string(args(root, 1, true)[0], "text id");
	const origins: Origins = {
		version,
		id: explicit(root, 0),
		kind: explicit(root),
		role: { origin: "unknown" },
	};
	const fields = new Map<string, string>();
	for (const field of root.children?.nodes ?? []) {
		const key = field.getName();
		check(
			["role", "foreground", "background"].includes(key) && !fields.has(key),
			`unsupported or duplicate ${key}${location(explicit(field))}`,
		);
		fields.set(key, string(args(field, 1)[0], key));
		origins[key] = explicit(field, 0);
	}
	const required = (key: string) =>
		string(fields.get(key), key + location(origins.kind));
	return {
		text: {
			id,
			kind: "text" as const,
			role: fields.get("role") ?? null,
			foreground: required("foreground"),
			background: required("background"),
		},
		origins,
	};
}

function object(value: unknown, path: string): asserts value is Dict {
	check(
		value && typeof value === "object" && !Array.isArray(value),
		`expected object: ${path}`,
	);
}
function only(value: Dict, keys: string[], path: string) {
	for (const key of Object.keys(value))
		check(keys.includes(key), `unsupported ${path}.${key}`);
}
function rgb(value: unknown, path: string): asserts value is RGB {
	check(
		Array.isArray(value) &&
			value.length === 3 &&
			Array.from(value).every(
				(n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1,
			),
		`invalid components: ${path}`,
	);
}
function decode(item: Dict, path: string): Token {
	if (!Object.hasOwn(item, "$value"))
		return { type: "group", children: group(item, path) };
	only(item, ["$type", "$value", "$description"], path);
	const type = item.$type;
	const value = item.$value;
	check(
		type === undefined || type === "color" || type === "dimension",
		`unsupported type: ${path}`,
	);
	if (typeof value === "string") {
		check(
			value.startsWith("{") && value.endsWith("}"),
			`invalid alias: ${path}`,
		);
		return {
			type: "alias",
			value: value.slice(1, -1),
			...(type && { declared: type }),
		};
	}
	object(value, path);
	if (type === "color") {
		only(value, ["colorSpace", "components"], path);
		check(value.colorSpace === "srgb", `unsupported color space: ${path}`);
		rgb(value.components, path);
		return { type, value: value.components };
	}
	check(type === "dimension", `missing type: ${path}`);
	only(value, ["unit", "value"], path);
	const { unit, value: n } = value;
	check(
		(unit === "px" || unit === "rem") &&
			typeof n === "number" &&
			Number.isFinite(n) &&
			n > 0,
		`invalid dimension: ${path}`,
	);
	return { type, unit, value: n };
}
function group(data: Dict, parent = ""): Table {
	const result: Table = Object.create(null);
	for (const key of Object.keys(data).sort()) {
		if (parent && key === "$description") continue;
		name(key, parent);
		const path = parent ? `${parent}.${key}` : key;
		const item = data[key];
		object(item, path);
		const token = decode(item, path);
		const description = item.$description;
		check(
			description === undefined || typeof description === "string",
			`invalid description: ${path}`,
		);
		result[key] = description === undefined ? token : { ...token, description };
	}
	return result;
}
function flatten(ir: Table, parent = "", out: Table = Object.create(null)) {
	for (const [key, item] of Object.entries(ir)) {
		const path = parent ? `${parent}.${key}` : key;
		if (item.type === "group") flatten(item.children, path, out);
		else out[path] = item;
	}
	return out;
}
function validated(data: unknown, origins: Origins) {
	object(data, "root");
	const ir = group(data);
	const all = flatten(ir);
	resolveAll(all, origins);
	return ir;
}
function resolveAll(all: Table, origins: Origins) {
	for (const first of Object.keys(all)) {
		let path = first;
		const chain = new Set<string>();
		while (true) {
			const token = all[path];
			if (token.type !== "alias") break;
			const where = path + location(origins[path]);
			check(!chain.has(path), `alias cycle: ${where}`);
			check(all[token.value], `missing target ${token.value}: ${where}`);
			chain.add(path);
			path = token.value;
		}
		for (const id of chain) {
			const alias = all[id];
			check(
				alias.type === "alias" &&
					(!alias.declared || alias.declared === all[path].type),
				`wrong alias type: ${id}${location(origins[id])}`,
			);
			all[id] = all[path];
		}
	}
}
export function fromDtcg(data: unknown) {
	return validated(data, {});
}
export function toDtcg(ir: Table): Dict {
	return Object.fromEntries(
		Object.entries(ir).map(([key, t]) => {
			const meta =
				t.description === undefined ? {} : { $description: t.description };
			switch (t.type) {
				case "group":
					return [key, { ...meta, ...toDtcg(t.children) }];
				case "alias":
					return [
						key,
						{
							...meta,
							...(t.declared && { $type: t.declared }),
							$value: `{${t.value}}`,
						},
					];
				default:
					return [
						key,
						{
							...meta,
							$type: t.type,
							$value:
								t.type === "color"
									? { colorSpace: "srgb", components: t.value }
									: { unit: t.unit, value: t.value },
						},
					];
			}
		}),
	);
}

export function readTokens(source: string) {
	const { nodes, version } = document(source);
	const origins: Origins = Object.create(null);
	function convert(nodes: Node[], parent = ""): Dict {
		const out: Dict = Object.create(null);
		for (const node of nodes) {
			const kind = node.getName();
			const alias = kind === "alias";
			check(
				["group", "color", "dimension", "alias"].includes(kind),
				`unsupported ${kind}${location(explicit(node))}`,
			);
			const [key, a, b, c] = args(
				node,
				kind === "group"
					? 1
					: kind === "color"
						? 4
						: alias && node.getArguments().length === 2
							? 2
							: 3,
				kind === "group",
				true,
			);
			const id = name(key, parent);
			const path = parent ? `${parent}.${id}` : id;
			check(
				!Object.hasOwn(out, id),
				`duplicate ${path}${location(explicit(node))}`,
			);
			origins[path] = explicit(node, kind === "group" ? 0 : 1);
			const entry: Dict =
				kind === "group"
					? convert(node.children?.nodes ?? [], path)
					: alias
						? {
								$value: `{${string(a, path)}}`,
								...(b !== undefined && { $type: b }),
							}
						: {
								$type: kind,
								$value:
									kind === "color"
										? { colorSpace: "srgb", components: [a, b, c] }
										: { value: a, unit: b },
							};
			const description = node.getProperty("description");
			if (description !== undefined) entry.$description = description;
			out[id] = entry;
		}
		return out;
	}
	return { ir: validated(convert(nodes), origins), origins, version };
}

export function toKdl(ir: Table, indent = ""): string {
	const quote = (text: string) => format(new Value(text));
	return Object.entries(ir)
		.map(([key, t]) => {
			const label = `${indent}${t.type} ${quote(key)}`;
			const meta =
				t.description === undefined
					? ""
					: ` description=${quote(t.description)}`;
			if (t.type === "group")
				return `${label}${meta} {\n${toKdl(t.children, `${indent}  `)}${indent}}\n`;
			const value =
				t.type === "alias"
					? quote(t.value) + (t.declared ? ` ${t.declared}` : "")
					: t.type === "color"
						? t.value.join(" ")
						: `${t.value} ${t.unit}`;
			return `${label} ${value}${meta}\n`;
		})
		.join("");
}

export function project(textKdl: string, tokensKdl: string) {
	const { text, origins } = readText(textKdl);
	const all = flatten(readTokens(tokensKdl).ir);
	const tokens: Record<string, { type: "color"; value: RGB | string }> =
		Object.create(null);
	for (const path of Object.keys(all).sort()) {
		const item = all[path];
		check(
			item.type === "color" || item.type === "alias",
			`not a color: ${path}`,
		);
		tokens[path] = { type: "color", value: item.value };
	}
	for (const key of ["foreground", "background"] as const)
		check(tokens[text[key]], `missing ${text[key]}${location(origins[key])}`);
	return { version: 1 as const, text, tokens };
}

export function hex(value: RGB) {
	rgb(value, "hex");
	const bytes = value.map((n) => Math.round(n * 255));
	return {
		value: `#${bytes.map((n) => n.toString(16).padStart(2, "0")).join("")}`,
		loss: bytes.some((n, i) => n / 255 !== value[i]),
	};
}
async function fingerprint(source: string) {
	const bytes = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(source),
	);
	return Array.from(new Uint8Array(bytes), (n) =>
		n.toString(16).padStart(2, "0"),
	).join("");
}
export function hash(projection: ReturnType<typeof project>) {
	return fingerprint(JSON.stringify(projection));
}
export function catalog(format: string, source: string) {
	check(format === "kdl" || format === "dtcg", "invalid format");
	const all = flatten(
		format === "kdl" ? readTokens(source).ir : uniqueDocument(source),
	);
	const tokens: Table = Object.create(null);
	resolveAll(all, {});
	for (const path of Object.keys(all).sort()) {
		const item = all[path];
		if (item.type === "color")
			tokens[path] = { type: item.type, value: item.value };
		else if (item.type === "dimension")
			tokens[path] = { type: item.type, value: item.value, unit: item.unit };
	}
	return { version: 1, tokens };
}
function uniqueDocument(source: string) {
	const data: unknown = JSON.parse(source);
	// JSON.parse validates syntax but keeps only the last occurrence of a key.
	const stack: Set<string>[] = [];
	for (let i = 0; i < source.length; i++) {
		if (source[i] === "{") stack.push(new Set());
		if (source[i] === "}") stack.pop();
		if (source[i] !== '"') continue;
		const start = i;
		while (source[++i] !== '"') if (source[i] === "\\") i++;
		let next = i + 1;
		while (/\s/.test(source[next])) next++;
		if (source[next] !== ":") continue;
		const key = JSON.parse(source.slice(start, i + 1));
		const keys = stack[stack.length - 1];
		check(!keys.has(key), `duplicate key ${key}`);
		keys.add(key);
	}
	return fromDtcg(data);
}
export async function preview(
	authority: "kdl" | "dtcg",
	source: string,
	destination: string,
	baseDtcg: string,
) {
	const dtcg = uniqueDocument;
	const kdl = (s: string) => readTokens(s).ir;
	const forward = authority === "kdl";
	const ir = (forward ? kdl : dtcg)(source);
	const readOutput = forward ? dtcg : kdl;
	const previous = readOutput(destination);
	const base = dtcg(baseDtcg);
	check(
		toKdl(previous) === toKdl(base) || toKdl(previous) === toKdl(ir),
		"conflict: destination changed",
	);
	const output = forward ? JSON.stringify(toDtcg(ir), null, 2) : toKdl(ir);
	check(
		JSON.stringify(readOutput(output)) === JSON.stringify(ir),
		"semantic loss",
	);
	return Object.freeze({
		output,
		source: await fingerprint(source),
		destination: await fingerprint(destination),
	});
}
export async function approve(
	plan: Awaited<ReturnType<typeof preview>>,
	source: string,
	destination: string,
) {
	check(
		(await fingerprint(source)) === plan.source &&
			(await fingerprint(destination)) === plan.destination,
		"stale preview",
	);
	return plan.output;
}
