import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { build } from "vite";
import solid from "vite-plugin-solid";
import { dialogSource } from "./source.ts";

const source = await dialogSource();

await mkdir("artifacts/solid", { recursive: true });
const css = await readFile("styled-system/styles.css", "utf8");
async function notice(name: string, file = "LICENSE") {
	const dir = `node_modules/${name}`;
	const { version, license } = JSON.parse(
		await readFile(`${dir}/package.json`, "utf8"),
	);
	return `## ${name} ${version} (${license})\n\n${await readFile(`${dir}/${file}`, "utf8")}`;
}
const core = await Promise.all(
	["ajv", "fast-deep-equal", "json-schema-traverse", "fast-uri"].map((name) =>
		notice(name),
	),
);
const web = [
	await notice("solid-js"),
	await notice("@pandacss/dev", "LICENSE.md"),
].join("\n\n");
if (web.includes("--")) throw Error("Unsafe HTML comment in license");
await writeFile(
	"THIRD_PARTY_NOTICES.md",
	`# XPRAX Core — third-party notices\n\n${core.join("\n\n")}\n`,
);
for (const [name, file, lang, title] of [
	["dialog", "index.html", "en", "Delete Atlas? · XPRAX"],
	["studio", "XPRAX_Studio.html", "id", "Kontras teks · XPRAX Studio"],
]) {
	const result = await build({
		configFile: false,
		plugins: [solid()],
		build: {
			write: false,
			lib: {
				entry: `examples/solid/${name}.tsx`,
				formats: ["iife"],
				name: "XPRAX",
			},
		},
	});
	const bundle = Array.isArray(result) ? result[0] : result;
	if (!("output" in bundle)) throw Error("Unexpected Vite watcher");
	const { output } = bundle;
	if (output.length !== 1 || output[0].type !== "chunk")
		throw Error(`Expected one inline bundle for ${name}`);
	const script = output[0].code.replace(/<\/script/gi, "<\\/script");
	const layout =
		name === "studio"
			? `@layer layout {${await readFile("examples/solid/studio.css", "utf8")}}`
			: "";
	await writeFile(
		`artifacts/solid/${file}`,
		`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${layout}${css}</style></head>
<body><div id="root"></div><script>${script}</script></body></html>\n<!-- Third-party notices\n${web}\n-->`,
	);
}
if (source !== (await dialogSource()))
	throw Error("Source changed during build");
const artifact = createHash("sha256")
	.update(await readFile("artifacts/solid/index.html"))
	.digest("hex");
await writeFile(
	"artifacts/solid/build.json",
	JSON.stringify({ source, artifact }),
);
