import { contrast, suggestInk } from "../../packages/analyzer";
import type { Fact, Finding } from "./contract";

export const textContrastRule = {
	id: "web.text-contrast",
	version: "1",
	title: "Text contrast",
	applicability: "Visible text on an opaque solid background",
	standard: "WCAG 2.2 SC 1.4.3",
};

function channels(hex: string) {
	return [1, 3, 5].map((index) =>
		Number.parseInt(hex.slice(index, index + 2), 16),
	);
}
function hex(values: number[]) {
	return `#${values
		.map((value) =>
			Math.max(0, Math.min(255, value)).toString(16).padStart(2, "0"),
		)
		.join("")}`;
}
export function suggestForeground(
	text: string,
	surface: string,
	minimum: number,
) {
	const ink = channels(text);
	const direction =
		contrast("#000000", surface).ratio > contrast("#ffffff", surface).ratio
			? -1
			: 1;
	for (let step = 1; step <= 255; step++) {
		const candidate = hex(ink.map((value) => value + direction * step));
		if (contrast(candidate, surface).ratio >= minimum) return candidate;
	}
	return suggestInk(surface);
}

export function evaluateFact(fact: Fact): Finding | undefined {
	const { ratio } = contrast(fact.text, fact.surface);
	const minimum = fact.textSize === "large" ? 3 : 4.5;
	if (ratio >= minimum) return undefined;
	const alternative = suggestForeground(fact.text, fact.surface, minimum);
	const alternativeRatio = contrast(alternative, fact.surface).ratio;
	const validated = alternativeRatio >= minimum;
	const { file, line, column } = fact.source;
	return {
		id: `${textContrastRule.id}:${file}:${line ?? 1}:${column ?? 1}`,
		ruleId: textContrastRule.id,
		ruleVersion: textContrastRule.version,
		target: fact.target,
		applicability: fact.applicability,
		evidenceOrigin: fact.evidenceOrigin,
		source: { ...fact.source },
		expected: { minimum, standard: textContrastRule.standard },
		observed: { text: fact.text, surface: fact.surface, ratio },
		severity: "error",
		certainty: "verified",
		cause: {
			confidence: fact.cause === "literal" ? "inferred" : "unknown",
			summary:
				fact.cause === "literal"
					? "Literal foreground and background colors on this element"
					: "Colors come from inherited or cascaded rules; the source rule is the cause",
		},
		message: `Text ${fact.text} on ${fact.surface} has contrast ${ratio.toFixed(2)}:1, below ${minimum}:1.`,
		consequence: "Low-vision users may be unable to read this text.",
		verification: validated
			? `Use ${alternative} (${alternativeRatio.toFixed(2)}:1) for this text and re-run xprax check.`
			: "Verify the rendered pair with runtime contrast evidence.",
		...(fact.repair ? { repair: { ...fact.repair } } : {}),
	};
}
