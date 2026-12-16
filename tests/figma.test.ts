import { expect, test } from "bun:test";
import { runInNewContext } from "node:vm";

test("Figma creation failure closes plugin with host error", async () => {
	const { plugin } = await import("../tools/figma");
	const messages: string[] = [];
	runInNewContext(plugin("color ink 0 0 0", 16), {
		figma: {
			variables: {
				createVariableCollection() {
					throw Error("Read only");
				},
			},
			closePlugin: (message: string) => messages.push(message),
		},
	});
	expect(messages).toEqual(["Error: Read only"]);
});

test("Figma import uses resolved colors and explicit rem scale", async () => {
	const { plugin } = await import("../tools/figma");
	const code = plugin(await Bun.file("fixtures/platform.kdl").text(), 18);
	const values = new Map();
	runInNewContext(code, {
		figma: {
			variables: {
				createVariableCollection: () => ({ defaultModeId: "mode" }),
				createVariable: (name: string, _: unknown, type: string) => ({
					setValueForMode: (mode: string, value: unknown) =>
						values.set(name, [type, mode, value]),
				}),
			},
			closePlugin() {},
		},
	});
	expect(values.get("semantic/text")).toEqual([
		"COLOR",
		"mode",
		{ r: 0, g: 0.5, b: 1 },
	]);
	expect(values.get("semantic/gap")).toEqual(["FLOAT", "mode", 9]);
	expect(() => plugin('color "bad/name" 0 0 1', 16)).toThrow("name");
	expect(() => plugin("dimension x 1 rem", 0)).toThrow("scale");
});
