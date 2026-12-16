import { expect, test } from "bun:test";
import { parse } from "@bgotink/kdl";
import {
	approve,
	fromDtcg,
	hash,
	hex,
	preview,
	project,
	readText,
	readTokens,
	toDtcg,
	toKdl,
} from "../interchange/index";
import { resolve } from "../packages/tokens";
import dark from "../themes/dark.json";
import light from "../themes/light.json";

const text = `text "example.title" {
 role normal
 foreground "semantic.text"
 background "semantic.surface"
}`;
const tokens = `group semantic description="palette" {
 color ink 0.123456789 0 0
 alias text semantic.ink
 color surface 1 1 1
}`;
test("KDL v2 qualification", () => {
	expect(parse("a bare #true { child }").nodes[0].getArguments()).toEqual([
		"bare",
		true,
	]);
	for (const bad of ["a true", "a {", 'a "'])
		expect(() => parse(bad)).toThrow();
});
test("canonical projection and origins", async () => {
	const p = project(text, tokens);
	expect(p.tokens["semantic.text"]).toEqual({
		type: "color",
		value: "semantic.ink",
	});
	const reordered = project(
		"version 1; text example.title { background semantic.surface; foreground semantic.text; role normal }",
		tokens
			.replace(" alias text semantic.ink", "")
			.replace("color ink", "alias text semantic.ink; color ink"),
	);
	expect(JSON.stringify(p)).toBe(JSON.stringify(reordered));
	expect(await hash(p)).toEqual(await hash(reordered));
	const unknown = text.replace("role normal", "");
	expect(project(unknown, tokens).text.role).toBeNull();
	expect(readText(unknown).origins.role.origin).toBe("unknown");
	expect(readText(text).origins.version.origin).toBe("inferred");
	expect(readText(text).origins.foreground.span?.start.line).toBe(3);
	expect(() =>
		project(text.replace("semantic.text", "missing"), tokens),
	).toThrow("3:");
	for (const invalid of [
		`${text}\n${text}`,
		`version 2;${text}`,
		text.replace("role normal", "role normal; role other"),
		text.replace("role normal", "role #true"),
	])
		expect(() => readText(invalid)).toThrow();
});
test("both round trips preserve edges, precision and descriptions", () => {
	const ir = readTokens(tokens).ir;
	const escaped = fromDtcg({ palette: { $description: "line\u0001\nnext" } });
	expect(readTokens(toKdl(escaped)).ir).toEqual(escaped);
	expect(fromDtcg(toDtcg(ir))).toEqual(ir);
	expect(toKdl(readTokens(toKdl(ir)).ir)).toBe(toKdl(ir));
	expect(hex([0.123456789, 0, 0])).toEqual({ value: "#1f0000", loss: true });
	for (const theme of [light, dark]) {
		const before = JSON.stringify(theme);
		const model = fromDtcg(theme);
		const back = readTokens(toKdl(model)).ir;
		expect(back).toEqual(model);
		expect(toDtcg(back)).toEqual(theme);
		expect(resolve(toDtcg(back))).toBe(resolve(theme));
		expect(JSON.stringify(theme)).toBe(before);
	}
});
test("reject loss and invalid references", () => {
	for (const invalid of [
		"color x 2 0 0",
		"color x #nan 0 0",
		"alias x y",
		"alias x y; alias y x",
		"color x 1 1 1; alias x x",
		"color x 1 1 1 extra=1",
		"version 2",
	])
		expect(() => readTokens(invalid)).toThrow();
	for (const invalid of [
		{ $extensions: {} },
		{ x: { $type: "color", $value: "{primitive.base}" }, ...light },
		{
			x: {
				$type: "color",
				$value: { colorSpace: "srgb", components: [0, 0, 0], alpha: 1 },
			},
		},
	])
		expect(() => fromDtcg(invalid)).toThrow();
});
test("preview refuses divergent changes and stale writes", async () => {
	await expect(
		preview("dtcg", '{"a":{},"\\u0061":{}}', "group a {}", '{"a":{}}'),
	).rejects.toThrow("duplicate");
	const base = JSON.stringify(toDtcg(readTokens(tokens).ir));
	const edited = tokens.replace("0.123456789", "0.4");
	const conflict = base.replace("0.123456789", "0.5");
	await expect(preview("kdl", edited, conflict, base)).rejects.toThrow(
		"conflict",
	);
	const plan = await preview("kdl", edited, base, base);
	const reverse = await preview("dtcg", conflict, tokens, base);
	expect(await approve(reverse, conflict, tokens)).toContain("0.5");
	expect(await approve(plan, edited, base)).toContain("0.4");
	await expect(approve(plan, tokens, base)).rejects.toThrow("stale");
	await expect(approve(plan, edited, conflict)).rejects.toThrow("stale");
});
