import { expect, test } from "bun:test";
import { resolve } from "../packages/tokens";
import dark from "../themes/dark.json";
import light from "../themes/light.json";

test("stable Dialog CSS in both themes", () => {
	for (const theme of [light, dark]) {
		const css = resolve(theme);
		expect(css).toStartWith(":root {");
		expect(css.match(/--[\w-]+:/g)).toEqual([
			"--surface:",
			"--text:",
			"--focus:",
			"--danger:",
			"--on-danger:",
			"--space:",
		]);
		expect(css).toContain("--space: 1rem;");
		expect(
			resolve({
				...theme,
				component: Object.fromEntries(
					Object.entries(theme.component).reverse(),
				),
			}),
		).toBe(css);
	}
	expect(resolve(light)).toContain("--surface: #ffffff;");
	expect(resolve(dark)).toContain("--surface: #141a21;");
});
test("alias diagnostics", () => {
	for (const [alias, error] of [
		["{primitive.absent}", /missing.*primitive.absent/i],
		["{component.text}", /cycle/i],
		["{primitive.base}", /color/i],
		["{component.focus}", /layer/i],
	] as const) {
		const input = structuredClone(light);
		input.semantic.text.$value = alias;
		expect(() => resolve(input)).toThrow(error);
	}
});
test("reject unsupported data before emitting CSS", () => {
	const input = structuredClone(light);
	input.primitive.base.$value.unit = "px;color:red";
	expect(() => resolve(input)).toThrow(/primitive.base/);
	input.primitive.base.$value.unit = "rem";
	input.primitive.blue.$value.components[0] = 2;
	expect(() => resolve(input)).toThrow(/primitive.blue/);
	expect(() => resolve({ ...dark, $extends: "other" })).toThrow(/extends/);
	expect(() => resolve(null)).toThrow();
});
