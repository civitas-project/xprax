const roles = ["surface", "text", "focus", "danger", "on-danger", "space"];
const layers = ["primitive", "semantic", "component"];

function record(input: unknown, path: string, keys: string[]) {
	if (!input || typeof input !== "object" || Array.isArray(input))
		throw Error(`${path}: expected object`);
	for (const key of Object.keys(input))
		if (!keys.includes(key)) throw Error(`${path}.${key}: unsupported`);
	for (const key of keys)
		if (!Object.hasOwn(input, key)) throw Error(`Missing ${path}.${key}`);
	return input as Record<string, unknown>;
}

function literal(input: unknown, path: string) {
	const { $type, $value } = record(input, path, ["$type", "$value"]);
	if ($type === "color") {
		const { colorSpace, components: c } = record($value, path, [
			"colorSpace",
			"components",
		]);
		if (
			colorSpace === "srgb" &&
			Array.isArray(c) &&
			c.length === 3 &&
			Array.from(c).every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
		)
			return {
				type: $type,
				css: `#${c
					.map((n) =>
						Math.round(n * 255)
							.toString(16)
							.padStart(2, "0"),
					)
					.join("")}`,
			};
	}
	if ($type === "dimension") {
		const { unit, value } = record($value, path, ["unit", "value"]);
		if (
			(unit === "rem" || unit === "px") &&
			typeof value === "number" &&
			Number.isFinite(value) &&
			value > 0
		)
			return { type: $type, css: `${value}${unit}` };
	}
	throw Error(`${path}: expected srgb color or positive px/rem dimension`);
}

export function resolve(input: unknown): string {
	const theme = record(input, "theme", layers);
	const values = new Map<string, ReturnType<typeof literal>>();
	const refs = new Map<string, string>();
	for (const layer of layers) {
		const group = record(
			theme[layer],
			layer,
			layer === "primitive"
				? ["canvas", "ink", "blue", "red", "contrast", "base"]
				: roles,
		);
		for (const [name, token] of Object.entries(group)) {
			const path = `${layer}.${name}`;
			if (layer === "primitive") {
				values.set(path, literal(token, path));
				continue;
			}
			const { $value } = record(token, path, ["$value"]);
			if (typeof $value !== "string" || !/^\{[a-z]+\.[a-z-]+\}$/.test($value))
				throw Error(`${path}: expected token alias`);
			refs.set(path, $value.slice(1, -1));
		}
	}
	function lookup(path: string, trail: string[]): ReturnType<typeof literal> {
		if (trail.includes(path))
			throw Error(`Alias cycle: ${[...trail, path].join(" -> ")}`);
		const value = values.get(path);
		if (value) return value;
		const ref = refs.get(path);
		if (!ref) throw Error(`Missing ${path} referenced by ${trail.at(-1)}`);
		const result = lookup(ref, [...trail, path]);
		const [layer, name] = path.split(".");
		if (!ref.startsWith(layer === "component" ? "semantic." : "primitive."))
			throw Error(`${path}: invalid layer reference ${ref}`);
		const expected = name === "space" ? "dimension" : "color";
		if (result.type !== expected)
			throw Error(`${path}: expected ${expected} from ${ref}`);
		values.set(path, result);
		return result;
	}
	for (const path of refs.keys()) lookup(path, []);
	const lines = roles.map(
		(name) => `  --${name}: ${lookup(`component.${name}`, []).css};`,
	);
	return `:root {\n${lines.join("\n")}\n}`;
}
