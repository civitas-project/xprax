const alias = (value: string) => ({ type: "color", value });
const gradient = { type: "gradient" };
const cycle = alias("cycle");
const missing = alias("absent");
const base = {
	ink: { type: "color", value: [0, 0, 0] },
	paper: { type: "color", value: [1, 1, 1] },
};
function entry(id: string, extra: object, role = "normal", foreground = "ink") {
	return {
		version: 1,
		text: { id, kind: "text", role, foreground, background: "paper" },
		tokens: { ...base, ...extra },
	};
}
export async function multiInput() {
	const raw = await Bun.file("evidence/m71/raw.json").text();
	const reverse = await Bun.file("evidence/m71/reverse.json").text();
	const entries = Object.entries({ gradient, cycle, missing });
	const cases = [
		entry("shared", {
			gradient,
			left: alias("a"),
			right: alias("b"),
			a: alias("b"),
			b: alias("a"),
		}),
		entry("missing", { gradient, missing }),
		entry(
			"bad",
			{ gradient, missing, bad: { type: "color", value: [2, 0, 0] } },
			"other",
		),
		entry("role", { gradient }, "other"),
		...["012", "021", "102", "120", "201", "210"].map((order) =>
			entry(
				order,
				Object.fromEntries([...order].map((i) => entries[Number(i)])),
			),
		),
		entry(
			"long",
			Object.fromEntries(
				Array.from({ length: 20000 }, (_, i) => [
					`k${i}`,
					alias(i === 19999 ? "ink" : `k${i + 1}`),
				]),
			),
			"normal",
			"k0",
		),
	];
	return `[${raw},${reverse},${cases.map((x) => JSON.stringify(x)).join(",")}]`;
}
const invalid = (id: string, diagnostic: string) => ({
	id,
	status: "invalid",
	diagnostic,
	ratio: null,
});
export const multiOracle = [
	invalid("multi", "alias-cycle"),
	invalid("multi", "alias-cycle"),
	invalid("shared", "alias-cycle"),
	invalid("missing", "missing-reference"),
	invalid("bad", "malformed"),
	{ id: "role", status: "unsupported", diagnostic: "gradient", ratio: null },
	...["012", "021", "102", "120", "201", "210"].map((id) =>
		invalid(id, "missing-reference"),
	),
	{ id: "long", status: "pass", diagnostic: null, ratio: 21 },
];
