import { expect, test } from "bun:test";
import {
	alphaContrast,
	contrast,
	gradientContrast,
	identityPalette,
} from "../packages/analyzer";

test("alpha composites encoded sRGB without rounding", () => {
	expect(alphaContrast("#00000080", "#ffffff")).toEqual(
		contrast("#7f7f7f", "#ffffff"),
	);
	expect(alphaContrast("#ffffff00", "#000000").ratio).toBe(1);
	expect(() => alphaContrast("#ffffff80", "#000000ff")).toThrow();
});
test("gradient bounds cover interior even when both stops pass", () => {
	expect(gradientContrast("#757575", ["#000000", "#ffffff"])).toMatchObject({
		lower: 1,
		verdict: "fail",
	});
	expect(gradientContrast("#000000", ["#ff0000", "#00ff00"]).verdict).not.toBe(
		"pass",
	);
	expect(gradientContrast("#ffffff", ["#000000", "#222222"]).verdict).toBe(
		"pass",
	);
	expect(() => gradientContrast("#ffffff", ["#000000"])).toThrow();
});
test("identity requires explicit exact colors", () => {
	expect(identityPalette("#abcdef", ["#ABCDEF"]).pass).toBe(true);
	expect(identityPalette("#abcdee", ["#ABCDEF"]).pass).toBe(false);
	expect(() => identityPalette("#abcdef", [])).toThrow();
});
