import { resolve } from "./tokens";

function luminance(hex: string) {
	if (!/^#[\da-f]{6}$/i.test(hex))
		throw new TypeError("Expected opaque #RRGGBB");
	return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
		const channel = Number.parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
		return (
			sum +
			weight *
				(channel <= 0.04045
					? channel / 12.92
					: ((channel + 0.055) / 1.055) ** 2.4)
		);
	}, 0);
}
export function evaluatePair(input: unknown) {
	if (
		!input ||
		typeof input !== "object" ||
		Object.keys(input).length !== 2 ||
		!("text" in input) ||
		!("surface" in input) ||
		typeof input.text !== "string" ||
		typeof input.surface !== "string"
	)
		throw Error("Expected text and surface");
	const { text, surface } = input;
	const { ratio, minimum, pass } = contrast(text, surface);
	return {
		target: "text-contrast",
		input: `normal:${text.toLowerCase()}:${surface.toLowerCase()}`,
		rule: "contrast",
		version: "1",
		observed: ratio,
		threshold: minimum,
		verdict: pass ? "pass" : "fail",
		diagnostic: pass ? null : "below-threshold",
		gaps: [] as string[],
	};
}
export function suggestInk(surface: string) {
	return contrast("#000000", surface).ratio >=
		contrast("#ffffff", surface).ratio
		? "#000000"
		: "#ffffff";
}
export function contrast(text: string, surface: string) {
	const a = luminance(text),
		b = luminance(surface);
	const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
	return { ratio, minimum: 4.5, pass: ratio >= 4.5 };
}

const registry = {
	name: ["Dialog purpose may be unclear", "Inspect accessible label"],
	contain: ["Keyboard focus can escape", "Review modal boundaries"],
	return: ["Keyboard position may be lost", "Restore trigger focus"],
	theme: ["Theme generation failed", "Repair the reported token path"],
	confirm: [
		"Confirmation audit trail incomplete",
		"Link a registered rule and attach evidence",
	],
};
type Observation = {
	location: string;
	reference?: string;
	evidence?: string;
	theme: unknown;
	namedDialogs: number;
	tabs: string[];
	controls: string[];
	afterClose: string;
	trigger: string;
};

export function analyze(input: Observation) {
	const {
		location,
		reference,
		evidence,
		namedDialogs,
		tabs,
		controls,
		afterClose,
		trigger,
	} = input;
	function finding(
		ruleId: keyof typeof registry,
		check: string,
		observed: unknown,
	) {
		const [risk, action] = registry[ruleId];
		return {
			ruleId,
			check,
			location,
			observed,
			applicability: "Confirmation dialog with connected trigger",
			risk,
			action,
			uncertainty: "Supplied sample only; cause unverified",
			evidence: evidence?.trim() || null,
		};
	}
	const findings: ReturnType<typeof finding>[] = [];
	if (!namedDialogs)
		findings.push(finding("name", "accessible-name", { namedDialogs }));
	if (tabs.some((id) => !controls.includes(id)))
		findings.push(finding("contain", "tab", { tabs, controls }));
	if (afterClose !== trigger)
		findings.push(finding("return", "escape", { afterClose, trigger }));
	try {
		resolve(input.theme);
	} catch (error) {
		findings.push(finding("theme", "alias", String(error)));
	}
	if (!reference || !Object.hasOwn(registry, reference))
		findings.push(finding("confirm", "reference", reference ?? null));
	if (!evidence?.trim())
		findings.push(finding("confirm", "evidence", evidence ?? null));
	return findings;
}
