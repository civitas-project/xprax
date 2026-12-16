import { getLocation, type Node, parse } from "@bgotink/kdl";

type Action = { id: string; label: string; effect: "dismiss" | "submit" };
const transitions = {
	ready: { submit: "pending" },
	pending: { fail: "failed", success: "succeeded" },
	failed: { submit: "pending" },
	succeeded: { reopen: "ready" },
} as const;

export function compile(source: string) {
	const nodes = parse(source, { storeLocations: true }).nodes;
	const [version, root] = nodes;
	function check(ok: unknown, code: string, node: Node): asserts ok {
		if (!ok)
			throw Error(
				`${code} atlas.kdl:${node ? getLocation(node)?.start.line : 1} ${node?.getName() ?? "document"}`,
			);
	}
	function value(n: Node, count = 1) {
		check(
			!n.getTag() &&
				n.entries.length === count &&
				n.getArguments().length === 1 &&
				!n.entries.some((e) => e.getTag()) &&
				Boolean(n.children) === (n === root),
			"shape",
			n,
		);
		return n.getArguments()[0];
	}
	check(
		version?.getName() === "version" && value(version) === 1,
		"version",
		version,
	);
	check(nodes.length === 2 && root?.getName() === "confirmation", "root", root);
	const origins: Record<string, unknown> = {
		version: { origin: "explicit", span: getLocation(version) },
		transitions: { origin: "inferred" },
	};
	const ids = new Set<string>();
	function identity(v: unknown, n: Node) {
		check(typeof v === "string" && /^[a-z][a-z0-9.-]*$/.test(v), "id", n);
		check(!ids.has(v), "duplicate", n);
		ids.add(v);
		return v;
	}
	const id = identity(value(root), root);
	origins.id = { origin: "explicit", span: getLocation(root) };
	const fields = new Map<string, Node>();
	const actions: Action[] = [];
	for (const n of root.children?.nodes ?? []) {
		const key = n.getName();
		if (key === "action") {
			const aid = identity(value(n, 3), n),
				label = n.getProperty("label"),
				effect = n.getProperty("effect");
			check(typeof label === "string" && label.trim(), "label", n);
			check(effect === "dismiss" || effect === "submit", "effect", n);
			actions.push({ id: aid, label, effect });
			origins[`action:${aid}`] = { origin: "explicit", span: getLocation(n) };
			continue;
		}
		check(
			[
				"title",
				"intent",
				"reversible",
				"target",
				"trigger",
				"feedback",
				"initial-focus",
			].includes(key),
			"field",
			n,
		);
		check(!fields.has(key), "duplicate", n);
		fields.set(key, n);
		origins[key] = { origin: "explicit", span: getLocation(n) };
	}
	function field(key: string) {
		const n = fields.get(key);
		check(n, `missing-${key}`, root);
		return n;
	}
	function text(key: string) {
		const n = field(key),
			v = value(n);
		check(typeof v === "string" && v.trim(), "text", n);
		return v;
	}
	check(
		text("intent") === "delete" && value(field("reversible")) === false,
		"intent",
		field("reversible"),
	);
	check(
		actions.length === 2 &&
			actions.filter((a) => a.effect === "submit").length === 1,
		"submit",
		root,
	);
	const initialFocus = text("initial-focus");
	check(
		actions.some((a) => a.id === initialFocus && a.effect === "dismiss"),
		"focus",
		field("initial-focus"),
	);
	const ref = (key: string) => identity(text(key), field(key));
	const model = {
		version: 1 as const,
		kind: "confirmation" as const,
		id,
		title: text("title"),
		target: ref("target"),
		intent: "delete" as const,
		reversible: false as const,
		trigger: { id: ref("trigger"), opens: id },
		initialFocus,
		actions,
		feedback: { id: ref("feedback"), operation: id },
		visibility: "closed",
		state: "ready",
		transitions,
	};
	return { model, origins };
}
export type Confirmation = ReturnType<typeof compile>["model"];
