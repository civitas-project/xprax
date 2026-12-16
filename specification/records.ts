import Ajv from "ajv";
export const concepts =
	"H1 H2 H3 H4 H5 I1 I2 I3 A1 A2 A3 S1 S2 S3 S4 S5 S6 N1 N2 N3".split(" ");
export const confirmationChecks = {
	"CONF-01": "Trigger opens the intended confirmation",
	"CONF-02": "Dismissal never submits",
	"CONF-03": "Pending activation produces one effect",
	"CONF-04": "Feedback belongs to the current attempt",
	"CONF-05": "Dismissal restores reachable focus",
};
const scenarios = {
	...confirmationChecks,
	contrast: "Compare opaque normal text with its solid surface",
	name: "Open and inspect accessible name",
	contain: "Cycle Tab and Shift+Tab, then Escape",
	return: "Close with and without trigger",
	theme: "Inspect keyboard focus in light and dark",
	confirm: "Cancel, confirm twice while pending, then retry after failure",
};
function rule(
	id: keyof typeof scenarios,
	milestone: string,
	assertion: string,
	dependencies: string[],
	refs: string[],
) {
	return {
		id,
		version: "1",
		source: `XPRAX_AGENT_PROTOCOL_6_3_ASTRA_LOW.md#${milestone}`,
		concepts: refs,
		applicability: "dialog",
		level: "required",
		assertion,
		validation: scenarios[id],
		exception: "None",
		dependencies,
	};
}
export const rules = [
	rule("name", "M3", "Modal has a nonempty accessible name", [], ["A3"]),
	rule(
		"contain",
		"M3",
		"Focus stays inside until Escape closes",
		["name"],
		["A3", "S5"],
	),
	rule(
		"return",
		"M3",
		"Focus returns to trigger or fallback",
		["contain"],
		["A3", "S5"],
	),
	rule(
		"theme",
		"M4",
		"Keyboard focus remains visible in both themes",
		["contain"],
		["A3"],
	),
	rule(
		"confirm",
		"M5",
		"Mock cancel submits nothing; explicit confirmation submits once per attempt",
		["return", "theme"],
		["S5"],
	),
];
export const catalogue = [
	...rules,
	...(
		Object.keys(confirmationChecks) as (keyof typeof confirmationChecks)[]
	).map((id) => ({
		...rule(id, "M76", confirmationChecks[id], [], ["A3", "S5"]),
		applicability: "confirmation",
		source: "docs/confirmation.md#relationships",
	})),
	{
		...rule(
			"contrast",
			"M33",
			"Normal text contrast is at least 4.5:1",
			[],
			["A3"],
		),
		applicability: "text-contrast",
		source: "WCAG 2.2 SC 1.4.3",
	},
];
export type Evidence = {
	version: "1";
	requirementId: string;
	artifact: string;
	scenario: string;
	environment: string;
	outcome: string;
	status: "pass" | "fail" | "not-tested" | "not-applicable" | "blocked";
	provenance: string;
	reason?: string;
};
const text = { type: "string", pattern: "\\S" };
const version = { const: "1" };
const fields = {
	version,
	id: text,
	source: text,
	concepts: {
		type: "array",
		items: { enum: concepts },
		uniqueItems: true,
		minItems: 1,
	},
	dependencies: { type: "array", items: text, uniqueItems: true },
	applicability: text,
	level: { enum: ["required", "recommended", "optional"] },
	assertion: text,
	validation: text,
	exception: text,
};
export const ruleSchema = {
	type: "object",
	properties: fields,
	required: Object.keys(fields),
	additionalProperties: false,
};
const evidenceFields = {
	version,
	requirementId: text,
	artifact: text,
	scenario: text,
	environment: text,
	outcome: text,
	status: { enum: ["pass", "fail", "not-tested", "not-applicable", "blocked"] },
	provenance: text,
};
export const evidenceSchema = {
	type: "object",
	properties: { ...evidenceFields, reason: text },
	required: Object.keys(evidenceFields),
	additionalProperties: false,
	if: { properties: { status: { enum: ["blocked", "not-applicable"] } } },
	// biome-ignore lint/suspicious/noThenProperty: JSON Schema conditional keyword
	then: { required: ["reason"] },
};
const ajv = new Ajv();
const validRule = ajv.compile<(typeof rules)[number]>(ruleSchema);
const validEvidence = ajv.compile<Evidence>(evidenceSchema);
export function validate(
	records: unknown[],
	rows: unknown,
): asserts rows is Evidence[] {
	const ids = new Set<string>();
	for (const r of records) {
		if (!validRule(r)) throw Error(ajv.errorsText(validRule.errors));
		if (ids.has(r.id) || r.validation !== scenarios[r.id])
			throw Error(`Duplicate or invalid rule ${r.id}`);
		ids.add(r.id);
	}
	for (const r of records as typeof rules)
		for (const d of r.dependencies)
			if (!ids.has(d)) throw Error(`Missing dependency ${d}`);
	if (!Array.isArray(rows)) throw Error("Expected evidence array");
	for (const e of rows) {
		if (!validEvidence(e)) throw Error(ajv.errorsText(validEvidence.errors));
		if (!ids.has(e.requirementId))
			throw Error(`Unknown requirement ${e.requirementId}`);
	}
}
