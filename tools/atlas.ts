import { compile } from "../interchange/interaction";

const { model, origins } = compile(await Bun.file("fixtures/atlas.kdl").text());
const json = (data: unknown) => `${JSON.stringify(data, null, 2)}\n`;
for (const [name, content] of [
	["atlas.json", json(model)],
	["atlas-origins.json", json(origins)],
	["atlas.sha256", `${Bun.SHA256.hash(json(model), "hex")}\n`],
]) {
	const file = Bun.file(`fixtures/${name}`);
	if ((await file.exists()) && (await file.text()) === content) continue;
	if (!Bun.argv.includes("--write")) throw Error(`drift: ${name}`);
	await Bun.write(file, content);
}
