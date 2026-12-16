import { resolve } from "./tokens";

function rgb(hex: string) {
	if (typeof hex !== "string" || !/^#[\da-f]{6}$/i.test(hex))
		throw new TypeError("Expected opaque #RRGGBB");
	return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
}
function luminance(bytes: number[]) {
	return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
		const channel = bytes[i] / 255;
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
	return score(luminance(rgb(text)), luminance(rgb(surface)));
}
function score(a: number, b: number) {
	const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
	return { ratio, minimum: 4.5, pass: ratio >= 4.5 };
}
export function alphaContrast(text: string, surface: string) {
	if (typeof text !== "string" || !/^#[\da-f]{8}$/i.test(text))
		throw TypeError("Expected #RRGGBBAA");
	const alpha = Number.parseInt(text.slice(7), 16),
		bg = rgb(surface);
	const blended = rgb(text.slice(0, 7)).map(
		(v, i) => (v * alpha + bg[i] * (255 - alpha)) / 255,
	);
	return score(luminance(blended), luminance(bg));
}
export function gradientContrast(text: string, stops: string[]) {
	if (!Array.isArray(stops) || stops.length < 2)
		throw TypeError("Expected at least two stops");
	const ink = luminance(rgb(text));
	let lower = Infinity,
		upper = Infinity,
		previous = rgb(stops[0]);
	for (const stop of stops) {
		const next = rgb(stop);
		// Each encoded sRGB channel stays between its endpoints; luminance is monotone per channel.
		const low = luminance(next.map((v, i) => Math.min(v, previous[i])));
		const high = luminance(next.map((v, i) => Math.max(v, previous[i])));
		lower = Math.min(
			lower,
			score(ink, Math.max(low, Math.min(high, ink))).ratio,
		);
		const a = luminance(previous),
			b = luminance(next);
		const crosses = ink >= Math.min(a, b) && ink <= Math.max(a, b);
		upper = Math.min(upper, crosses ? 1 : score(ink, b).ratio);
		previous = next;
	}
	const minimum = 4.5;
	return {
		lower,
		upper,
		minimum,
		verdict: lower >= minimum ? "pass" : upper < minimum ? "fail" : "unknown",
	};
}
export function identityPalette(color: string, palette: string[]) {
	if (!Array.isArray(palette) || !palette.length)
		throw TypeError("Expected explicit palette");
	rgb(color);
	for (const item of palette) rgb(item);
	return {
		pass: palette.some((item) => item.toLowerCase() === color.toLowerCase()),
	};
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
